// Dados SINTÉTICOS.
import assert from 'node:assert/strict'
import test from 'node:test'
import { faturasPorMes, gastosPorCategoria, historico } from './painel/regras/panorama.js'

const base = { categoria: 'Casa', area: 'pessoal', parcelas: 1, pagas: 0 }
const itens = [
  { ...base, id: 'c', tipo: 'cartao', valor: null, data: '2026-01-01' },
  { ...base, id: 'g', tipo: 'divida', cartaoId: 'c', nome: 'Geladeira', valor: 1000, parcelas: 3, pagas: 1, data: '2026-11-10' },
  { ...base, id: 'd', tipo: 'divida', nome: 'Empréstimo', valor: 900, parcelas: 3, data: '2026-11-10' },
  { ...base, id: 'p', tipo: 'saida', origem: 'g', nome: 'Geladeira 1/3', valor: 334, data: '2026-11-10' },
  { ...base, id: 's', tipo: 'saida', nome: 'Uber', valor: 50, categoria: 'Transporte', data: '2026-12-02' },
  { ...base, id: 'e', tipo: 'entrada', nome: 'Salário', valor: 5000, data: '2026-12-05' },
]

test('saídas e faturas ficam separadas, sem contar a parcela duas vezes', () => {
  assert.deepEqual(gastosPorCategoria(itens, '2026-11', 'saidas').map(g => [g.categoria, g.valor]), [['Casa', 334]])
  assert.deepEqual(gastosPorCategoria(itens, '2026-12', 'saidas').map(g => [g.categoria, g.valor]), [['Transporte', 50]])
  assert.deepEqual(gastosPorCategoria(itens, '2026-12', 'faturas').map(g => [g.categoria, g.valor]), [['Casa', 333]])
})

test('faturas em aberto só somam o cartão e o que falta pagar', () => {
  assert.deepEqual(faturasPorMes(itens, '2026-11', 4).map(f => f.valor), [0, 333, 333, 0])
})

test('histórico atravessa a virada do ano e mostra mês vazio como zero', () => {
  const h = historico(itens, '2027-01', 3)
  assert.deepEqual(h, [{ mes: '2026-11', entradas: 0, saidas: 334 }, { mes: '2026-12', entradas: 5000, saidas: 50 }, { mes: '2027-01', entradas: 0, saidas: 0 }])
})
