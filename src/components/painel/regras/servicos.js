// Onde o gasto foi feito: apps e lugares, por categoria.
// Apps conferidos em 24/12/2026: iFood, 99Food, Rappi, Keeta, aiqfome, Uber, 99 e inDrive.
export const servicos = {
  Alimentação: [
    ['ifood', 'iFood', true], ['99food', '99Food', true], ['rappi', 'Rappi', true], ['keeta', 'Keeta', true], ['aiqfome', 'aiqfome', true],
    ['mercado', 'Mercado'], ['comida', 'Restaurante'], ['outro', 'Outro app', true],
  ],
  Transporte: [
    ['uber', 'Uber', true], ['99', '99', true], ['indrive', 'inDrive', true],
    ['taxi', 'Táxi'], ['onibus', 'Ônibus e metrô'], ['combustivel', 'Posto'], ['outro', 'Outro app', true],
  ],
}
const todos = Object.values(servicos).flat()
const limpar = texto => (texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
const porNome = [['ifood', /\bifood\b/], ['99food', /\b99 ?food\b/], ['rappi', /\brappi\b/], ['keeta', /\bkeeta\b/], ['aiqfome', /\baiqfome\b/],
  ['uber', /\buber\b/], ['99', /^99( ?(pop|app|moto|taxi))?$/], ['indrive', /\bindrive\b/], ['combustivel', /^combustivel$/], ['comida', /^comida$/]]

// Registros antigos não guardavam o serviço: só são ligados a ele quando o nome diz qual é.
export function servicoDe(item) {
  const lista = servicos[item.categoria]
  if (!lista) return null
  if (lista.some(([id]) => id === item.servico)) return item.servico
  if (item.servico === 'sem') return null
  const nome = limpar(item.nome)
  const achado = porNome.find(([, regra]) => regra.test(nome))?.[0] || lista.find(([id, texto]) => id !== 'outro' && limpar(texto) === nome)?.[0]
  return lista.some(([id]) => id === achado) ? achado : null
}
export function nomeDoServico(item) {
  const id = servicoDe(item)
  return id === 'outro' ? item.app || 'Outro app' : todos.find(([k]) => k === id)?.[1] || null
}
export const ehApp = id => !!todos.find(([k]) => k === id)?.[2]

// Soma por serviço. O que não tem serviço fica em "sem", para a conta fechar com o total.
export function porServico(gastos) {
  const soma = { sem: 0, ids: {}, outros: {} }
  for (const g of gastos) {
    const id = servicoDe(g)
    if (!id) soma.sem += g.valor
    else if (id === 'outro') soma.outros[nomeDoServico(g)] = (soma.outros[nomeDoServico(g)] || 0) + g.valor
    else soma.ids[id] = (soma.ids[id] || 0) + g.valor
  }
  return soma
}
