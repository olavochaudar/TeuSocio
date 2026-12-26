import test from 'node:test'
import assert from 'node:assert/strict'
import { nomeDoServico, porServico, servicoDe } from './painel/regras/servicos.js'

const gasto = (nome, valor, categoria, resto) => ({ tipo: 'saida', nome, valor, categoria, ...resto })

test('a soma por serviço fecha com o total, inclusive sem app definido', () => {
  const lista = [gasto('Supermercado', 18640, 'Alimentação'), gasto('Pizza', 5000, 'Alimentação', { servico: 'rappi' }),
    gasto('Marmita', 2000, 'Alimentação', { servico: 'outro', app: 'App do bairro' }), gasto('iFood', 3000, 'Alimentação')]
  const r = porServico(lista)
  assert.equal(r.sem, 18640)
  assert.deepEqual(r.ids, { rappi: 5000, ifood: 3000 })
  assert.deepEqual(r.outros, { 'App do bairro': 2000 })
  const total = r.sem + [...Object.values(r.ids), ...Object.values(r.outros)].reduce((a, b) => a + b, 0)
  assert.equal(total, lista.reduce((s, i) => s + i.valor, 0))
})
test('registros antigos continuam ligados ao serviço', () => {
  assert.equal(servicoDe(gasto('Lanche', 1, 'Alimentação', { servico: 'comida' })), 'comida')
  assert.equal(servicoDe(gasto('Corrida', 1, 'Transporte', { servico: 'taxi' })), 'taxi')
  assert.equal(servicoDe(gasto('99', 1, 'Transporte')), '99')
  assert.equal(servicoDe(gasto('99Food', 1, 'Alimentação')), '99food')
})
test('não adivinha o serviço nem mistura categorias', () => {
  assert.equal(servicoDe(gasto('Conserto 99 reais', 1, 'Transporte')), null)
  assert.equal(servicoDe(gasto('Uber', 1, 'Alimentação')), null)
  assert.equal(servicoDe(gasto('Uber', 1, 'Transporte', { servico: 'sem' })), null)
  assert.equal(nomeDoServico(gasto('Aluguel', 1, 'Casa')), null)
})
