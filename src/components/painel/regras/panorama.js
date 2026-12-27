import { deslocar } from './dados.js'
import { parcelasDe } from './motor.js'

const comprasNoCartao = itens => itens.filter(i => i.tipo === 'divida' && i.cartaoId)

// `saidas` soma o que saiu do caixa; `faturas` soma as parcelas do cartão que vencem no mês.
// As duas não se misturam: a fatura paga já virou saída e contaria duas vezes.
export function gastosPorCategoria(itens, mes, origem) {
  const linhas = origem === 'saidas'
    ? itens.filter(i => i.tipo === 'saida' && i.data.startsWith(mes)).map(i => ({ id: i.id, nome: i.nome, data: i.data, valor: i.valor, registro: i }))
    : comprasNoCartao(itens).flatMap(i => parcelasDe(i).filter(p => p.data.startsWith(mes)).map(p => ({ id: p.id, nome: p.nome, data: p.data, valor: p.valor, registro: i })))
  const grupos = new Map()
  for (const linha of linhas) {
    const { categoria } = linha.registro
    const grupo = grupos.get(categoria) || { categoria, valor: 0, itens: [] }
    grupo.valor += linha.valor
    grupo.itens.push(linha)
    grupos.set(categoria, grupo)
  }
  for (const g of grupos.values()) g.itens.sort((a, b) => b.data.localeCompare(a.data))
  return [...grupos.values()].sort((a, b) => b.valor - a.valor)
}

// Entradas e saídas de cada mês, terminando no mês escolhido.
export function historico(itens, mes, quantos) {
  const meses = Array.from({ length: quantos }, (_, i) => ({ mes: deslocar(mes, i - quantos + 1), entradas: 0, saidas: 0 }))
  const porMes = new Map(meses.map(m => [m.mes, m]))
  for (const i of itens) {
    const m = porMes.get(i.data?.slice(0, 7))
    if (m && i.tipo === 'entrada') m.entradas += i.valor
    if (m && i.tipo === 'saida') m.saidas += i.valor
  }
  return meses
}

// Parcelas do cartão ainda não pagas, a partir do mês escolhido.
export function faturasPorMes(itens, mes, quantos) {
  const abertas = comprasNoCartao(itens).flatMap(i => parcelasDe(i).slice(i.pagas))
  return Array.from({ length: quantos }, (_, n) => {
    const ref = deslocar(mes, n)
    return { mes: ref, valor: abertas.reduce((s, p) => p.data.startsWith(ref) ? s + p.valor : s, 0) }
  })
}
