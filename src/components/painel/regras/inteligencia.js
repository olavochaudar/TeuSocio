// Central de Inteligência: regras fixas, sem IA. Todo aviso leva valor, período, a conta feita e os registros de origem.
import { normalizar } from './alertas.js'
import { curta, deslocar } from './dados.js'
import { aReceber, doNegocio } from './empresa.js'
import { projetar, rodar, somarDias } from './fluxo.js'
import { calcular } from './motor.js'
import { nomeMes, plural } from './texto.js'

const soma = (lista, ler = i => i.valor) => lista.reduce((s, i) => s + ler(i), 0)
const pct = (a, b) => b ? a / b * 100 : 0
const porcento = n => Math.round(n) + '%'
const semPonto = data => curta(data).replace(/\.$/, '')
const naoOperacional = ['Empréstimos', 'Aporte dos sócios', 'Retirada dos sócios']
const agrupar = (lista, chave) => {
  const mapa = new Map()
  for (const i of lista) { const k = chave(i); if (k) mapa.set(k, [...(mapa.get(k) || []), i]) }
  return mapa
}
const origem = i => ({ id: i.id, nome: i.nome, data: i.vencimento || i.data, valor: i.valor, sentido: i.sentido || i.tipo })

export function analisar(empresa, todos, hoje, fixos) {
  const itens = doNegocio(todos)
  const mes = hoje.slice(0, 7)
  const saidas = itens.filter(i => i.tipo === 'saida' && i.data <= hoje && !naoOperacional.includes(i.categoria))
  const contato = id => empresa.contatos.find(c => c.id === id)?.nome
  const avisos = []
  const por = a => avisos.push({ registros: [], ...a })

  // 1. Falta de caixa
  const p = projetar(empresa, todos, hoje, 90, fixos)
  if (!p.conhecido) por({ id: 'saldo', tipo: 'dados', grau: 2, titulo: 'Falta dizer quanto você tem hoje', valor: null, periodo: 'Hoje',
    texto: 'Sem um saldo de partida, não dá para avisar se vai faltar dinheiro.', acao: ['saldo', 'Informar saldo'] })
  else if (p.falta) {
    // Venda do dia a dia não tem previsão anotada. A média ajuda a pessoa a julgar o aviso.
    const completos = [1, 2, 3].map(n => soma(itens.filter(i => i.tipo === 'entrada' && i.categoria === 'Vendas' && i.data.startsWith(deslocar(mes, -n))))).filter(v => v > 0)
    const ate = p.lista.filter(e => e.data <= p.falta.data)
    const entra = soma(ate.filter(e => e.sentido === 'entrada')), sai = soma(ate.filter(e => e.sentido === 'saida'))
    por({ id: 'falta', tipo: 'caixa', grau: p.falta.data <= somarDias(hoje, 30) ? 3 : 2, titulo: p.saldo < 0 ? 'O saldo já está negativo' : 'Pode faltar dinheiro em ' + semPonto(p.falta.data), valor: p.menor.saldo, rotulo: 'Pior saldo previsto, em ' + curta(p.menor.data),
      periodo: 'Próximos 90 dias', texto: 'Com o que está anotado, o dinheiro não cobre as contas até essa data.',
      calculo: [['Saldo de hoje', p.saldo], ['Entradas previstas até ' + curta(p.falta.data), entra], ['Saídas previstas até ' + curta(p.falta.data), -sai], ['Saldo previsto no dia', p.falta.saldo]],
      registros: ate.map(origem), referencia: completos.length ? ['Média de vendas recebidas por mês, fora desta conta', Math.round(soma(completos, v => v) / completos.length)] : undefined,
      limite: 'Só entra na conta o que já está anotado. Vendas do dia a dia que ainda vão acontecer não entram.' + (p.fora.length ? ' Vendas atrasadas também ficaram fora, porque não há data certa para receber.' : ''), acao: ['caixa', 'Ver fluxo de caixa'] })
  }

  // 2. Contas vencidas e próximas
  const agenda = calcular(itens, mes, hoje).agenda
  const vencidas = agenda.filter(i => i.atrasada), semana = agenda.filter(i => !i.atrasada && i.data <= somarDias(hoje, 7))
  if (vencidas.length) por({ id: 'vencidas', tipo: 'vencimento', grau: 3, titulo: plural(vencidas.length, 'conta em atraso', 'contas em atraso'), valor: soma(vencidas), periodo: 'Até ' + curta(somarDias(hoje, -1)),
    texto: 'Se já pagou, anote a baixa. Se não, confira juros e multa com quem cobra.', calculo: [['Soma do que está em aberto', soma(vencidas)]], registros: vencidas.map(origem), acao: ['contas', 'Ver contas'] })
  if (semana.length) por({ id: 'semana', tipo: 'vencimento', grau: 2, titulo: plural(semana.length, 'conta vence', 'contas vencem') + ' em até 7 dias', valor: soma(semana), periodo: curta(hoje) + ' a ' + curta(somarDias(hoje, 7)),
    texto: p.conhecido ? p.saldo >= soma(semana) + soma(vencidas) ? 'O saldo de hoje cobre essas contas e as atrasadas.' : 'O saldo de hoje não cobre essas contas e as atrasadas.' : 'Informe o saldo para saber se ele cobre essas contas.',
    calculo: [['Vencem no período', soma(semana)], vencidas.length && ['Atrasadas', soma(vencidas)], p.conhecido && ['Saldo de hoje', p.saldo]].filter(Boolean), registros: semana.map(origem), acao: ['contas', 'Ver contas'] })

  // 3. Inadimplência: do que venceu nos últimos 90 dias, quanto não entrou
  const vendas = aReceber(empresa, itens, hoje)
  const atrasadas = vendas.filter(v => v.atrasada)
  if (atrasadas.length) {
    const janela = vendas.filter(v => v.data < hoje && v.data >= somarDias(hoje, -90))
    const venceu = soma(janela, v => v.total), aberto = soma(janela.filter(v => v.atrasada))
    por({ id: 'inadimplencia', tipo: 'receber', grau: 3, titulo: plural(atrasadas.length, 'venda em atraso', 'vendas em atraso'), valor: soma(atrasadas), periodo: 'Vencidas até ' + curta(somarDias(hoje, -1)),
      texto: venceu ? 'Do que venceu nos últimos 90 dias, ' + porcento(pct(aberto, venceu)) + ' ainda não entrou.' : 'Todas venceram há mais de 90 dias.',
      calculo: [['Venceu nos últimos 90 dias', venceu], ['Já entrou', venceu - aberto], ['Falta entrar', aberto], aberto !== soma(atrasadas) && ['Atrasos mais antigos', soma(atrasadas) - aberto]].filter(Boolean),
      registros: atrasadas.map(v => ({ ...origem({ ...v, sentido: 'entrada' }), lembrete: true, quem: contato(v.contatoId) })), acao: ['clientes', 'Ver clientes'] })
  }

  // 4. Concentração nos últimos 90 dias
  const desde = somarDias(hoje, -90)
  const recentes = saidas.filter(i => i.data >= desde), total = soma(recentes)
  const maior = (grupos, minimo) => [...grupos].map(([nome, l]) => ({ nome, l, valor: soma(l) })).sort((a, b) => b.valor - a.valor).find(g => g.valor >= minimo)
  const contas = new Map(itens.filter(i => i.contatoId).map(i => [i.id, i.contatoId]))
  const periodo90 = curta(desde) + ' a ' + curta(hoje)
  if (recentes.length >= 5) {
    const cat = maior(agrupar(recentes, i => i.categoria), total * .4)
    if (cat) por({ id: 'gasto-categoria', tipo: 'concentracao', grau: 1, titulo: cat.nome + ' leva ' + porcento(pct(cat.valor, total)) + ' dos gastos', valor: cat.valor, periodo: periodo90,
      texto: 'Uma mudança de preço aqui pesa mais do que em qualquer outra categoria.', calculo: [[cat.nome, cat.valor], ['Todos os gastos', total]], registros: cat.l.map(origem), acao: ['movimentos', 'Ver movimentações'] })
    const forn = maior(agrupar(recentes, i => i.contatoId || contas.get(i.origem)), total * .3)
    if (forn && contato(forn.nome)) por({ id: 'gasto-fornecedor', tipo: 'concentracao', grau: 1, titulo: contato(forn.nome) + ' recebe ' + porcento(pct(forn.valor, total)) + ' do que você gasta', valor: forn.valor, periodo: periodo90,
      texto: 'Vale ter uma segunda opção de fornecedor.', calculo: [[contato(forn.nome), forn.valor], ['Todos os gastos', total]], registros: forn.l.map(origem), acao: ['fornecedores', 'Ver fornecedores'] })
  }
  const receitas = itens.filter(i => i.tipo === 'entrada' && i.categoria === 'Vendas' && i.data >= desde && i.data <= hoje)
  const origemVenda = new Map(empresa.receber.map(r => [r.id, r.contatoId]))
  const cli = receitas.length >= 5 && maior(agrupar(receitas, i => i.contatoId || origemVenda.get(i.origem)), soma(receitas) * .4)
  if (cli && contato(cli.nome)) por({ id: 'cliente', tipo: 'concentracao', grau: 2, titulo: contato(cli.nome) + ' responde por ' + porcento(pct(cli.valor, soma(receitas))) + ' das vendas', valor: cli.valor, periodo: periodo90,
    texto: 'Se esse cliente parar de comprar, o caixa sente. Conta só vendas recebidas.', calculo: [[contato(cli.nome), cli.valor], ['Vendas recebidas', soma(receitas)]], registros: cli.l.map(origem), acao: ['clientes', 'Ver clientes'] })

  // 5. Despesas que se repetem nos três últimos meses completos
  const [m1, m2, m3, m4] = [1, 2, 3, 4].map(n => deslocar(mes, -n))
  const doMes = m => saidas.filter(i => i.data.startsWith(m))
  const nomes = m => agrupar(doMes(m), i => normalizar(i.nome.replace(/ · \d+\/\d+$/, '')) || i.nome)
  const [n1, n2, n3] = [m1, m2, m3].map(nomes)
  const fixas = [...n1].filter(([k]) => n2.has(k) && n3.has(k)).map(([k, l]) => ({ nome: l[0].nome, l, valor: soma(l), antes: (soma(n2.get(k)) + soma(n3.get(k))) / 2 }))
  if (fixas.length) por({ id: 'recorrentes', tipo: 'recorrente', grau: 1, titulo: plural(fixas.length, 'despesa se repete', 'despesas se repetem') + ' todo mês', valor: soma(fixas), rotulo: 'Soma em ' + nomeMes(m1), periodo: nomeMes(m3) + ' a ' + nomeMes(m1),
    texto: 'Apareceram com o mesmo nome nos três últimos meses completos. Vale rever as que você não usa mais.', calculo: fixas.sort((a, b) => b.valor - a.valor).slice(0, 6).map(f => [f.nome, f.valor]), registros: fixas.flatMap(f => f.l).map(origem), limite: fixas.length > 6 ? 'A conta mostra as seis maiores; o valor soma todas.' : undefined, acao: ['movimentos', 'Ver movimentações'] })

  // 6. O que vale revisar. Não é promessa de economia.
  const base = [m2, m3, m4].filter(m => doMes(m).length)
  if (base.length >= 2) for (const [cat, l] of agrupar(doMes(m1), i => i.categoria)) {
    const media = Math.round(soma(base, m => soma(doMes(m).filter(i => i.categoria === cat))) / base.length)
    const subiu = soma(l) - media
    if (media > 0 && subiu >= 5000 && subiu >= media * .2) por({ id: 'subiu-' + cat, tipo: 'economia', grau: 2, titulo: cat + ' subiu ' + porcento(pct(subiu, media)), valor: subiu, rotulo: 'Acima da média', periodo: nomeMes(m1) + ', comparado com ' + plural(base.length, 'mês anterior', 'meses anteriores'),
      texto: 'Vale revisar o que mudou. Pode ser preço, volume ou uma compra fora do normal.', calculo: [['Gasto em ' + nomeMes(m1), soma(l)], ['Média anterior', media], ['Diferença', subiu]], registros: l.map(origem), acao: ['movimentos', 'Ver movimentações'] })
  }
  const comJuros = saidas.filter(i => i.juros > 0 && i.data >= desde)
  if (comJuros.length) por({ id: 'juros', tipo: 'economia', grau: 2, titulo: 'Juros e multas pagos', valor: soma(comJuros, i => i.juros), periodo: periodo90, texto: 'Pagar no dia evita esse custo nas próximas contas.',
    calculo: comJuros.slice(0, 6).map(i => [i.nome, i.juros]), registros: comJuros.map(origem), acao: ['contas', 'Ver contas'] })
  const iguais = [...agrupar(saidas.filter(i => i.data >= desde && !i.parcial), i => [i.data, i.valor, normalizar(i.nome) || i.nome].join('|'))].filter(([, l]) => l.length > 1)
  if (iguais.length) por({ id: 'repetidas', tipo: 'economia', grau: 2, titulo: 'Possível lançamento repetido', valor: soma(iguais, ([, l]) => l[0].valor * (l.length - 1)), rotulo: 'Se for mesmo repetido', periodo: periodo90,
    texto: 'Mesmo nome, dia e valor. Confira antes de excluir.', calculo: iguais.slice(0, 6).map(([, l]) => [l[0].nome + ', ' + l.length + ' vezes', l[0].valor]), registros: iguais.flatMap(([, l]) => l).map(origem), acao: ['movimentos', 'Ver movimentações'] })

  // 7. Orçamento
  for (const o of orcado(itens, mes, hoje)) if (o.total >= o.limite * .8) por({ id: 'orcamento-' + o.categoria, tipo: 'orcamento', grau: o.total > o.limite ? 3 : 2, titulo: 'Orçamento de ' + o.categoria + (o.total > o.limite ? ' estourou' : ' perto do limite'), valor: o.total, periodo: nomeMes(mes),
    texto: 'Soma o que já saiu com o que ainda vence no mês.', calculo: [['Já saiu', o.gasto], ['Ainda vence', o.aberto], ['Limite', o.limite]], registros: o.registros.map(origem), acao: ['orcamento', 'Ver orçamento'] })

  // 8. Sem anotação
  if (p.aConfirmar.length) por({ id: 'equipe', tipo: 'dados', grau: 1, titulo: 'Equipe sem pagamento anotado', valor: soma(p.aConfirmar), rotulo: 'Estimativa', periodo: nomeMes(mes), texto: 'O dia de pagar passou e não há anotação. Pode já ter sido pago, então ficou fora da projeção.', calculo: p.aConfirmar.map(f => [f.nome, f.valor]), acao: ['equipe', 'Ver funcionários'] })
  return avisos.sort((a, b) => b.grau - a.grau)
}

export function orcado(todos, mes, hoje) {
  const itens = doNegocio(todos)
  const porId = new Map(itens.map(i => [i.id, i]))
  const agenda = calcular(itens, mes, hoje).agenda.filter(p => p.data.startsWith(mes))
  return itens.filter(i => i.tipo === 'limite').map(l => {
    const feitas = itens.filter(i => i.tipo === 'saida' && i.categoria === l.categoria && i.data.startsWith(mes) && i.data <= hoje)
    const abertas = agenda.filter(p => porId.get(p.id).categoria === l.categoria)
    const gasto = soma(feitas), aberto = soma(abertas)
    return { id: l.id, categoria: l.categoria, limite: l.valor, gasto, aberto, total: gasto + aberto, registros: [...feitas, ...abertas.map(p => ({ ...p, sentido: 'saida' }))] }
  }).sort((a, b) => b.total / b.limite - a.total / a.limite)
}

// Mês contra mês anterior. No mês em andamento, compara até o mesmo dia para não parecer que caiu.
export function comparar(todos, mes, hoje) {
  const itens = doNegocio(todos).filter(i => ['entrada', 'saida'].includes(i.tipo) && i.data <= hoje)
  const antes = deslocar(mes, -1), parcial = mes === hoje.slice(0, 7), dia = parcial ? hoje.slice(8) : '31'
  const de = m => itens.filter(i => i.data.startsWith(m) && i.data.slice(8) <= dia)
  const [a, b] = [de(antes), de(mes)]
  const valor = (l, tipo, cat) => soma(l.filter(i => i.tipo === tipo && (!cat || i.categoria === cat)))
  const categorias = [...new Set([...a, ...b].filter(i => i.tipo === 'saida').map(i => i.categoria))]
  const linha = (nome, tipo, cat) => { const x = valor(a, tipo, cat), y = valor(b, tipo, cat); return { nome, antes: x, agora: y, diferenca: y - x, tipo } }
  return { antes, parcial, dia: Number(dia), linhas: [linha('Entradas', 'entrada'), linha('Saídas', 'saida')], categorias: categorias.map(c => linha(c, 'saida', c)).sort((x, y) => y.agora - x.agora || y.antes - x.antes) }
}

// Simulação: devolve uma projeção nova e não altera nenhum registro.
export function simular(p, { categoria, corte = 0, antecipar = [], taxa = 0 }) {
  const ids = new Set(antecipar)
  let cortado = 0, custo = 0
  const lista = p.lista.map(e => {
    if (e.sentido === 'saida' && corte && (!categoria || e.categoria === categoria) && e.vencimento >= p.hoje) {
      const tira = Math.round(e.valor * corte / 100)
      cortado += tira
      return { ...e, valor: e.valor - tira }
    }
    if (e.fonte === 'venda' && ids.has(e.id)) {
      const desconto = Math.round(e.valor * taxa / 100)
      custo += desconto
      return { ...e, data: p.hoje, valor: e.valor - desconto }
    }
    return e
  })
  return { ...p, lista, ...rodar(p.saldo, lista, p.hoje, p.dias), cortado, custo }
}
