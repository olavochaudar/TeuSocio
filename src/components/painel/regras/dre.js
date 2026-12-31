// Resultado gerencial por competência: conta a venda e a despesa no mês em que aconteceram, pagas ou não. Não é saldo de caixa.
import { doNegocio, pagoNaFolha } from './empresa.js'

const FORA = ['Empréstimos', 'Aporte dos sócios', 'Retirada dos sócios']
const padrao = { Fornecedores: 'variavel', 'Taxas bancárias': 'variavel', Aluguel: 'fixo', 'Água, luz e internet': 'fixo', 'Salário': 'fixo', Assinaturas: 'fixo' }
// O que a pessoa escolheu vale mais do que a sugestão da categoria.
export const naturezaDe = i => i.natureza || padrao[i.categoria] || null
const soma = lista => lista.reduce((s, i) => s + i.valor, 0)

// Cada fato entra uma vez. O pagamento de uma conta não repete a conta; a baixa de uma venda não repete a venda.
export function competencia(empresa, todos) {
  const itens = doNegocio(todos)
  const compromissos = new Set(itens.filter(i => ['conta', 'divida'].includes(i.tipo)).map(i => i.id))
  const vendas = new Set(empresa.receber.map(r => r.id))
  const fatos = []
  for (const i of itens) {
    const mes = i.competencia || i.data.slice(0, 7)
    if (compromissos.has(i.id)) fatos.push({ ...i, mes, sentido: 'saida' })
    if (i.tipo === 'entrada' && !vendas.has(i.origem) || i.tipo === 'saida' && !compromissos.has(i.origem)) {
      // O salário pertence ao mês trabalhado, que está na ligação da baixa.
      const daFolha = i.tipo === 'saida' && /:(\d{4}-\d{2})$/.exec(i.origem || '')?.[1]
      fatos.push({ ...i, valor: i.valor - (i.juros || 0), mes: daFolha || mes, sentido: i.tipo })
    }
    // Juros e descontos aparecem só na baixa, então pertencem ao mês do pagamento.
    if (i.juros) fatos.push({ id: i.id, nome: 'Juros de ' + i.nome, valor: i.juros, mes: i.data.slice(0, 7), data: i.data, sentido: i.tipo, financeiro: true, centro: i.centro })
    if (i.desconto) fatos.push({ id: i.id, nome: 'Desconto em ' + i.nome, valor: i.desconto, mes: i.data.slice(0, 7), data: i.data, sentido: i.tipo === 'saida' ? 'entrada' : 'saida', financeiro: true, centro: i.centro })
  }
  for (const r of empresa.receber) fatos.push({ ...r, categoria: r.categoria || 'Vendas', mes: r.competencia || r.data.slice(0, 7), sentido: 'entrada' })
  return fatos.filter(f => f.valor > 0)
}

export function dre(empresa, todos, mes) {
  const doMes = competencia(empresa, todos).filter(f => f.mes === mes)
  const fora = doMes.filter(f => FORA.includes(f.categoria))
  const conta = doMes.filter(f => !FORA.includes(f.categoria))
  const financeiros = conta.filter(f => f.financeiro)
  const comuns = conta.filter(f => !f.financeiro)
  const vendas = comuns.filter(f => f.sentido === 'entrada' && f.categoria === 'Vendas')
  const semClasse = comuns.filter(f => f.sentido === 'entrada' && f.categoria !== 'Vendas')
  const despesas = comuns.filter(f => f.sentido === 'saida')
  const impostos = despesas.filter(f => f.categoria === 'Impostos')
  const outras = despesas.filter(f => f.categoria !== 'Impostos')
  const variaveis = outras.filter(f => naturezaDe(f) === 'variavel'), fixas = outras.filter(f => naturezaDe(f) === 'fixo'), aClassificar = outras.filter(f => !naturezaDe(f))
  const receita = soma(vendas), liquida = receita - soma(impostos)
  const contribuicao = liquida - soma(variaveis)
  const operacional = contribuicao - soma(fixas) - soma(aClassificar)
  const financeiro = soma(financeiros.filter(f => f.sentido === 'entrada')) - soma(financeiros.filter(f => f.sentido === 'saida'))
  const resultado = operacional + financeiro
  const parte = v => receita ? v / receita * 100 : null
  // Quanto precisa vender para pagar os custos fixos. Só dá para dizer com tudo classificado.
  const equilibrio = !aClassificar.length && contribuicao > 0 && fixas.length ? Math.ceil(soma(fixas) * receita / contribuicao) : null

  const centros = new Map()
  for (const f of [...vendas, ...despesas]) {
    const nome = f.centro || 'Sem centro de custo'
    const c = centros.get(nome) || { nome, receita: 0, despesa: 0 }
    c[f.sentido === 'entrada' ? 'receita' : 'despesa'] += f.valor
    centros.set(nome, c)
  }
  const semSalario = empresa.equipe.filter(p => p.inicio.slice(0, 7) <= mes && !pagoNaFolha(p, mes, doNegocio(todos)))
  const limites = [
    semSalario.length > 0 && !despesas.some(f => f.categoria === 'Salário') && 'O pagamento da equipe deste mês ainda não foi anotado, então o lucro parece maior do que é.',
    !vendas.length && 'Não há venda neste mês, então não dá para calcular a margem.',
    aClassificar.length > 0 && 'Há despesas sem dizer se são fixas ou variáveis. Elas entram no resultado, mas a margem de contribuição pode mudar.',
    semClasse.length > 0 && 'Há entradas que não são vendas, empréstimo nem aporte. Elas ficaram fora do resultado.',
    despesas.some(f => f.tipo === 'divida') && 'Compra parcelada entra inteira no mês da primeira parcela, a não ser que você informe outro mês.',
  ].filter(Boolean)
  return {
    mes, receita, liquida, contribuicao, operacional, financeiro, resultado, equilibrio, limites, semClasse, fora,
    margem: parte(resultado), margemContribuicao: parte(contribuicao),
    grupos: [
      { id: 'vendas', nome: 'Vendas do mês', valor: receita, registros: vendas },
      { id: 'impostos', nome: 'Impostos', valor: -soma(impostos), registros: impostos },
      { id: 'variaveis', nome: 'Custos variáveis', valor: -soma(variaveis), registros: variaveis },
      { id: 'contribuicao', nome: 'Margem de contribuição', valor: contribuicao, total: true },
      { id: 'fixas', nome: 'Custos fixos', valor: -soma(fixas), registros: fixas },
      { id: 'classificar', nome: 'Despesas a classificar', valor: -soma(aClassificar), registros: aClassificar },
      { id: 'financeiro', nome: 'Juros e descontos', valor: financeiro, registros: financeiros },
      { id: 'resultado', nome: 'Resultado do mês', valor: resultado, total: true },
    ].filter(g => g.total || g.registros.length || g.id === 'vendas'),
    centros: [...centros.values()].map(c => ({ ...c, resultado: c.receita - c.despesa })).sort((a, b) => b.receita - a.receita || b.despesa - a.despesa),
  }
}

export const centrosDe = (empresa, itens) => [...new Set([...itens, ...empresa.receber].map(i => i.centro).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
