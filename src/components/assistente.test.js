import test from 'node:test'
import assert from 'node:assert/strict'
import { responder } from './painel/regras/assistente.js'

// SINTÉTICO
const base = { area: 'pessoal', parcelas: 1, pagas: 0 }
const itens = [
  { ...base, id: '1', tipo: 'entrada', nome: 'Salário', valor: 500000, categoria: 'Salário', data: '2026-12-05' },
  { ...base, id: '2', tipo: 'saida', nome: 'Aluguel', valor: 150000, categoria: 'Casa', data: '2026-12-06' },
  { ...base, id: '3', tipo: 'saida', nome: 'iFood', valor: 5000, categoria: 'Alimentação', data: '2026-12-07', servico: 'ifood' },
  { ...base, id: '4', tipo: 'saida', nome: 'Mercado', valor: 30000, categoria: 'Alimentação', data: '2026-11-07' },
  { ...base, id: '5', tipo: 'conta', nome: 'Internet', valor: 10000, categoria: 'Casa', data: '2026-12-30' },
  { ...base, id: '6', tipo: 'limite', nome: 'Alimentação', valor: 4000, categoria: 'Alimentação', data: '2026-12-01' },
]
const r = (q, lista = itens) => responder(q, lista, '2026-12', '2026-12-28')

test('saldo, previsão e gastos', () => {
  assert.equal(r('Quanto sobrou?').valor, 345000)
  assert.equal(r('Quanto vai sobrar?').valor, 335000)
  assert.equal(r('Quanto gastei com casa?').valor, 150000)
  assert.equal(r('Quanto gastei com alimentação no mês passado?').valor, 30000)
  assert.equal(r('Quanto gastei com ifood?').valor, 5000)
  assert.equal(r('Quanto recebi?').valor, 500000)
})
test('maior gasto traz a categoria e a proporção', () => {
  const maior = r('Onde mais gastei?')
  assert.equal(maior.linhas[0].nome, 'Casa')
  assert.equal(maior.linhas[0].parte, 150000 / 155000)
})
test('vencimento e orçamento', () => {
  assert.match(r('O que vence agora?').texto, /Internet/)
  assert.equal(r('O que vence agora?').valor, 10000)
  const orcamento = r('Como está o orçamento?')
  assert.match(orcamento.texto, /1 categoria passou/)
  assert.equal(orcamento.linhas[0].parte, 1.25)
})
test('sem registros ou sem entender, responde sem quebrar', () => {
  for (const q of ['Quanto sobrou?', 'Onde mais gastei?', 'O que vence agora?', 'Há gastos repetidos?', 'Como está o orçamento?', 'Quanto vai sobrar?', 'Quanto devo no cartão?', 'metas', 'xyz'])
    assert.ok(r(q, []).rotulo)
  assert.match(r('xyz').texto, /Posso consultar/)
})
