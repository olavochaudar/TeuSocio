// Área da empresa. Entradas, saídas e contas a pagar são os mesmos registros do painel (área "negocio");
// aqui ficam só o que é da gestão: equipe, contatos e vendas a receber.
import { calcular } from './motor.js'
import { deslocar, iso } from './dados.js'
import { calcularMei, calcularPresumido, calcularSimples, custoDe } from './impostos.js'

// A calculadora de impostos só aparece no site depois que um contador conferir as regras. Até lá, fica só em desenvolvimento.
export const comImpostos = !!import.meta.env?.DEV
export const telas = { empresa: 'Visão da empresa', caixa: 'Fluxo de caixa', ...(comImpostos && { impostos: 'Impostos' }), equipe: 'Funcionários', clientes: 'Clientes', fornecedores: 'Fornecedores' }
export const vazia = { regime: '', atividade: '', folha12: {}, receita12: {}, local: 0, reducao: 0, equipe: [], contatos: [], receber: [] }
export const lerEmpresa = dados => ({ ...vazia, ...dados?.empresa })

const soma = (lista, ler = i => i.valor) => lista.reduce((s, i) => s + ler(i), 0)
const ehCaixa = i => i.tipo === 'entrada' || i.tipo === 'saida'
export const doNegocio = itens => itens.filter(i => i.area === 'negocio')

// Uma venda a receber está recebida quando existe a entrada criada na baixa.
export function aReceber(empresa, itens, hoje) {
  const baixas = new Set(itens.filter(i => i.tipo === 'entrada' && i.origem).map(i => i.origem))
  return empresa.receber.map(r => ({ ...r, recebida: baixas.has(r.id), atrasada: !baixas.has(r.id) && r.data < hoje }))
    .sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0)
}

export const chaveFolha = (pessoa, mes) => pessoa.id + ':' + mes
export const pagoNaFolha = (pessoa, mes, itens) => itens.find(i => i.tipo === 'saida' && i.origem === chaveFolha(pessoa, mes))

// Resultado do mês pelo que entrou e saiu de verdade.
const grupos = [['Impostos', 'Impostos'], ['Fornecedores', 'Fornecedores'], ['Salário', 'Equipe']]
export function resultado(itens, mes) {
  const doMes = doNegocio(itens).filter(i => ehCaixa(i) && i.data.startsWith(mes))
  const entradas = soma(doMes.filter(i => i.tipo === 'entrada'))
  const saidas = doMes.filter(i => i.tipo === 'saida')
  const linhas = grupos.map(([categoria, nome]) => [nome, soma(saidas.filter(i => i.categoria === categoria))])
  const total = soma(saidas)
  linhas.push(['Outras despesas', total - soma(linhas, l => l[1])])
  return { entradas, saidas: total, saldo: entradas - total, linhas: linhas.filter(l => l[1] > 0), margem: entradas ? (entradas - total) / entradas * 100 : null }
}

export function historico(itens, mes, quantos = 6) {
  return Array.from({ length: quantos }, (_, i) => deslocar(mes, i - quantos + 1)).map(m => ({ mes: m, ...resultado(itens, m) }))
}

// Contas da empresa em aberto, com a próxima parcela de cada uma.
export function aPagar(itens, hoje) {
  const porId = new Map(itens.map(i => [i.id, i]))
  return calcular(doNegocio(itens), hoje.slice(0, 7), hoje).agenda.filter(p => p.numero === (porId.get(p.id).pagas ?? 0) + 1)
}

// O que ainda deve entrar e sair até a data, com os atrasados. `antes` ordena os vencimentos em uma fila só.
export function previsao(empresa, itens, hoje, dias = 30) {
  const fim = new Date(hoje + 'T12:00')
  fim.setDate(fim.getDate() + dias)
  const ate = iso(fim)
  const pagar = calcular(doNegocio(itens), hoje.slice(0, 7), hoje).agenda.filter(p => p.data <= ate).map(p => ({ ...p, sentido: 'saida' }))
  const receber = aReceber(empresa, itens, hoje).filter(r => !r.recebida && r.data <= ate).map(r => ({ ...r, sentido: 'entrada' }))
  const lista = [...pagar, ...receber].sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0)
  const entrar = soma(receber), sair = soma(pagar)
  return { lista, entrar, sair, saldo: entrar - sair }
}

// Só vendas contam como faturamento: ajuste, empréstimo e reembolso em outra categoria ficam fora.
export const vendasDe = (itens, mes) => soma(doNegocio(itens).filter(i => i.tipo === 'entrada' && i.categoria === 'Vendas' && i.data.startsWith(mes)))
export function vendas12(itens, mes) {
  return soma(Array.from({ length: 12 }, (_, i) => vendasDe(itens, deslocar(mes, -i - 1))), v => v)
}
export function vendasDoAno(itens, mes) {
  return soma(doNegocio(itens).filter(i => i.tipo === 'entrada' && i.categoria === 'Vendas' && i.data.slice(0, 4) === mes.slice(0, 4) && i.data.slice(0, 7) <= mes))
}

// Para o fator R contam salários, pró-labore, FGTS e o INSS da empresa. Prestador não entra.
export function folhaMensal(empresa) {
  return soma(empresa.equipe.filter(p => p.vinculo !== 'prestador'), p => { const c = custoDe(p, empresa); return p.salario + c.fgts + c.patronal })
}
export const custoEquipe = empresa => soma(empresa.equipe, p => custoDe(p, empresa).total)

// O total de 12 meses informado à mão vale só para o mês em que foi escrito.
export function impostoDoMes(empresa, itens, mes, ajustes = {}) {
  const receita = ajustes.receita ?? vendasDe(itens, mes)
  const receita12 = empresa.receita12[mes] ?? vendas12(itens, mes)
  const folha12 = empresa.folha12[mes] ?? folhaMensal(empresa) * 12
  if (!empresa.regime || !empresa.atividade) return null
  if (empresa.regime === 'mei') return { ...calcularMei({ atividade: empresa.atividade, mes }), receita }
  if (empresa.regime === 'simples') return { ...calcularSimples({ atividade: empresa.atividade, receita, receita12, folha12, mes }), receita, receita12, folha12 }
  return { ...calcularPresumido({ atividade: empresa.atividade, receita, mes, compras: ajustes.compras, local: empresa.local, reducao: empresa.reducao }), receita }
}

export const nomeGuia = mes => 'DAS de ' + new Date(mes + '-01T12:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
export function criarGuia(valor, mes) {
  return { id: crypto.randomUUID(), tipo: 'conta', nome: nomeGuia(mes), valor, categoria: 'Impostos', area: 'negocio', data: deslocar(mes, 1) + '-20', parcelas: 1, pagas: 0, guia: mes }
}

// Movimento de cada cliente ou fornecedor. O pagamento de uma conta herda o contato dela.
export function porContato(empresa, itens, hoje) {
  const contas = new Map(itens.filter(i => i.tipo === 'conta' && i.contatoId).map(i => [i.id, i.contatoId]))
  const vendas = new Map(empresa.receber.filter(r => r.contatoId).map(r => [r.id, r.contatoId]))
  const mapa = new Map(empresa.contatos.map(c => [c.id, { total: 0, aberto: 0, atrasado: 0, ultima: '', vezes: 0 }]))
  for (const i of itens) {
    if (ehCaixa(i)) {
      const ficha = mapa.get(i.contatoId || contas.get(i.origem) || vendas.get(i.origem))
      if (!ficha) continue
      ficha.total += i.valor
      ficha.vezes++
      if (i.data > ficha.ultima) ficha.ultima = i.data
    } else if (i.tipo === 'conta' && !i.pagas && mapa.has(i.contatoId)) {
      const ficha = mapa.get(i.contatoId)
      ficha.aberto += i.valor
      if (i.data < hoje) ficha.atrasado += i.valor
    }
  }
  for (const r of aReceber(empresa, itens, hoje)) {
    const ficha = mapa.get(r.contatoId)
    if (!ficha || r.recebida) continue
    ficha.aberto += r.valor
    if (r.atrasada) ficha.atrasado += r.valor
  }
  return mapa
}

/* Exemplo SINTÉTICO, só na demonstração. Tudo leva o prefixo "ex-pj" para poder ser retirado de uma vez. */
const EXEMPLO = 'ex-pj'
export const ehExemplo = i => String(i.id).startsWith(EXEMPLO)
export function comExemplo(dados, hoje) {
  const mes = hoje.slice(0, 7)
  const dia = n => { const d = new Date(hoje + 'T12:00'); d.setDate(d.getDate() + n); return iso(d) }
  const itens = []
  const vendas = [1180000, 1265000, 1090000, 1340000, 1415000, 1520000]
  vendas.forEach((valor, n) => {
    const m = deslocar(mes, n - 5)
    const em = d => { const data = m + '-' + d; return data > hoje ? hoje : data }
    const novo = (chave, tipo, nome, v, categoria, d, extra) => itens.push({ id: [EXEMPLO, m, chave].join('-'), tipo, nome, valor: v, categoria, area: 'negocio', data: em(d), parcelas: 1, pagas: 0, ...extra })
    novo('v1', 'entrada', 'Vendas no balcão', Math.round(valor * .6), 'Vendas', '10')
    novo('v2', 'entrada', 'Encomendas', valor - Math.round(valor * .6), 'Vendas', '22', { contatoId: 'ex-pj-c1' })
    novo('f1', 'saida', 'Farinha e açúcar', 268000 + n * 9000, 'Fornecedores', '08', { contatoId: 'ex-pj-f1' })
    novo('f2', 'saida', 'Caixas e embalagens', 84000 + n * 3000, 'Fornecedores', '12', { contatoId: 'ex-pj-f2' })
    novo('a1', 'saida', 'Aluguel da loja', 220000, 'Outros', '05')
    if (n < 5) novo('d1', 'saida', nomeGuia(deslocar(m, -1)), Math.round((vendas[n - 1] ?? 1100000) * .04), 'Impostos', '20')
    if (n < 5) for (const [id, nome, liquido] of [['e1', 'Ana Exemplo', 183086], ['e2', 'Bruno Exemplo', 161211]]) {
      novo('s' + id, 'saida', 'Salário de ' + nome, liquido, 'Salário', '28', { origem: 'ex-pj-' + id + ':' + m })
    }
  })
  itens.push({ id: EXEMPLO + '-k1', tipo: 'conta', nome: 'Boleto da farinha', valor: 143000, categoria: 'Fornecedores', area: 'negocio', data: dia(6), parcelas: 1, pagas: 0, contatoId: 'ex-pj-f1' })
  const empresa = lerEmpresa(dados)
  return { ...dados, itens: [...itens, ...dados.itens], empresa: {
    ...empresa, regime: empresa.regime || 'simples', atividade: empresa.atividade || 'comercio',
    equipe: [...empresa.equipe,
      { id: 'ex-pj-e1', nome: 'Ana Exemplo', cargo: 'Confeiteira', salario: 200000, vinculo: 'clt', inicio: deslocar(mes, -14) + '-01', dia: 5 },
      { id: 'ex-pj-e2', nome: 'Bruno Exemplo', cargo: 'Atendente', salario: 174300, vinculo: 'clt', inicio: deslocar(mes, -7) + '-01', dia: 5 }],
    contatos: [...empresa.contatos,
      { id: 'ex-pj-c1', tipo: 'cliente', nome: 'Buffet Exemplo', telefone: '', email: '', nota: 'Encomendas todo mês' },
      { id: 'ex-pj-c2', tipo: 'cliente', nome: 'Escola Exemplo', telefone: '', email: '', nota: 'Lanche das festas' },
      { id: 'ex-pj-f1', tipo: 'fornecedor', nome: 'Moinho Exemplo', telefone: '', email: '', nota: 'Entrega às terças' },
      { id: 'ex-pj-f2', tipo: 'fornecedor', nome: 'Embalagens Exemplo', telefone: '', email: '', nota: '' }],
    receber: [...empresa.receber,
      { id: 'ex-pj-r1', nome: 'Bolo de casamento', valor: 98000, data: dia(-3), contatoId: 'ex-pj-c1' },
      { id: 'ex-pj-r2', nome: 'Lanches da festa', valor: 156000, data: dia(9), contatoId: 'ex-pj-c2' }],
  } }
}
export function semExemplo(dados) {
  const e = lerEmpresa(dados)
  const fica = lista => lista.filter(i => !ehExemplo(i))
  return { ...dados, itens: fica(dados.itens), empresa: { ...e, equipe: fica(e.equipe), contatos: fica(e.contatos), receber: fica(e.receber) } }
}
