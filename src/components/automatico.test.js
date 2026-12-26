import assert from 'node:assert/strict'
import test from 'node:test'
import { categorizar, executar, mesSeguinte, organizar, retomar, sugestoes } from './painel/regras/automatico.js'

// Dados SINTÉTICOS
const fixo = { id: 'f', tipo: 'saida', nome: 'Streaming', valor: 3990, categoria: 'Assinaturas', area: 'pessoal', dia: 31, proxima: '2026-01-31' }

test('dia 31 respeita meses curtos e não se perde', () => {
  assert.equal(mesSeguinte('2026-01-31', 31), '2026-02-28')
  assert.equal(mesSeguinte('2026-02-28', 31), '2026-03-31')
  assert.equal(mesSeguinte('2026-12-31', 31), '2027-01-31')
  assert.equal(mesSeguinte('2028-01-30', 30), '2028-02-29')
})

test('cria os meses atrasados uma única vez', () => {
  const r = executar([fixo], [], '2026-03-31')
  assert.deepEqual(r.novos.map(i => i.data), ['2026-01-31', '2026-02-28', '2026-03-31'])
  assert.equal(r.fixos[0].proxima, '2026-04-30')
  const de_novo = executar(r.fixos, r.novos, '2026-03-31')
  assert.equal(de_novo.novos.length, 0)
  assert.equal(de_novo.mudou, false)
  assert.equal(executar([fixo], r.novos, '2026-03-31').novos.length, 0)
})

test('excluir o lançamento criado não faz ele voltar', () => {
  const r = executar([fixo], [], '2026-01-31')
  assert.equal(executar(r.fixos, [], '2026-01-31').novos.length, 0)
})

test('contas entram com 30 dias de antecedência e regra pausada não cria nada', () => {
  const conta = { ...fixo, tipo: 'conta', dia: 10, proxima: '2026-05-10' }
  assert.equal(executar([conta], [], '2026-04-09').novos.length, 0)
  assert.equal(executar([conta], [], '2026-04-10').novos.length, 1)
  assert.equal(executar([{ ...conta, pausado: true }], [], '2026-09-10').novos.length, 0)
  assert.equal(retomar({ ...conta, pausado: true }, '2026-09-11').proxima, '2026-10-10')
})

test('palavras da pessoa vêm antes das sugestões prontas', () => {
  const palavras = [{ termo: 'Zé', categoria: 'Casa' }, { termo: 'Padaria do Zé', categoria: 'Fornecedores' }]
  assert.equal(categorizar('PADARIA DO ZE 22', palavras), 'Fornecedores')
  assert.equal(categorizar('Uber centro', palavras), 'Transporte')
  assert.equal(categorizar('Algo', palavras), 'Outros')
})

test('organizar só muda registros em Outros', () => {
  const itens = [
    { tipo: 'saida', nome: 'Uber', categoria: 'Outros' }, { tipo: 'saida', nome: 'Uber', categoria: 'Lazer' },
    { tipo: 'conta', nome: 'Uber', categoria: 'Outros' }, { tipo: 'saida', nome: 'xyz', categoria: 'Outros' },
  ]
  const r = organizar(itens, [])
  assert.equal(r.total, 1)
  assert.deepEqual(r.itens.map(i => i.categoria), ['Transporte', 'Lazer', 'Outros', 'Outros'])
})

test('sugere o que se repete em meses seguidos e ainda não tem regra', () => {
  const g = (nome, data, valor = 100) => ({ tipo: 'saida', nome, data, valor, area: 'pessoal', categoria: 'Casa' })
  const itens = [g('Aluguel', '2026-02-05'), g('Aluguel', '2026-03-05'), g('Única', '2026-03-01'), g('Pulou', '2026-01-01'), g('Pulou', '2026-03-01'), g('Mudou', '2026-02-01', 1), g('Mudou', '2026-03-01', 2)]
  assert.deepEqual(sugestoes(itens, [], '2026-03-10').map(s => [s.nome, s.dia, s.proxima]), [['Aluguel', 5, '2026-04-05']])
  assert.equal(sugestoes(itens, [{ tipo: 'saida', area: 'pessoal', nome: 'aluguel' }], '2026-03-10').length, 0)
})
