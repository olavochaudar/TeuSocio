import test from 'node:test'
import assert from 'node:assert/strict'
import { conferir, diasDesde, semConta, sobra, vincular } from './painel/regras/contas.js'
import { saldoBanco } from './painel/regras/bancos.js'

// Dados SINTÉTICOS.
const banco = { id: 'b', tipo: 'banco', area: 'pessoal', valor: 100000, data: '2026-12-01' }
const itens = [banco,
  { id: 'e', tipo: 'entrada', area: 'pessoal', valor: 50000, data: '2026-12-05' },
  { id: 's', tipo: 'saida', area: 'pessoal', valor: 20000, data: '2026-12-06' },
  { id: 'n', tipo: 'saida', area: 'negocio', valor: 900, data: '2026-12-06' },
  { id: 'v', tipo: 'saida', area: 'pessoal', valor: 700, data: '2026-12-07', bancoId: 'b' },
  { id: 'o', tipo: 'saida', area: 'pessoal', valor: 800, data: '2026-11-07' }]
const conta = todos => todos.find(i => i.id === 'b')
const saldo = todos => saldoBanco(conta(todos), todos)

test('lista só os lançamentos do mês, da mesma área e sem conta', () => {
  assert.deepEqual(semConta(itens, '2026-12', 'pessoal').map(i => i.id), ['e', 's'])
})
test('ligar mantendo o saldo não muda o valor de hoje', () => {
  const novos = vincular(['e', 's'], banco, itens, true)
  assert.equal(saldo(novos), saldo(itens))
  assert.equal(novos.filter(i => i.bancoId === 'b').length, 3)
})
test('ligar sem manter o saldo soma entradas e tira saídas', () => {
  assert.equal(saldo(vincular(['e', 's'], banco, itens, false)), saldo(itens) + 30000)
})
test('conferir só acerta o saldo, sem criar lançamento', () => {
  const novos = conferir(banco, itens, 120050, '2026-12-25', false)
  assert.equal(saldo(novos), 120050)
  assert.equal(novos.length, itens.length)
  assert.equal(conta(novos).conferido, '2026-12-25')
})
test('conferir registrando cria entrada ou saída com a diferença exata', () => {
  for (const [alvo, tipo] of [[120050, 'entrada'], [1, 'saida'], [-500, 'saida']]) {
    const novos = conferir(banco, itens, alvo, '2026-12-25', true)
    assert.equal(saldo(novos), alvo)
    assert.equal(novos[0].tipo, tipo)
    assert.equal(conta(novos).valor, banco.valor)
  }
})
test('conferir com saldo igual só guarda a data', () => {
  const novos = conferir(banco, itens, saldo(itens), '2026-12-25', true)
  assert.equal(novos.length, itens.length)
  assert.equal(conta(novos).conferido, '2026-12-25')
})
test('a sobra desconta atrasados e o mês atual, sem os meses seguintes', () => {
  const agenda = [{ data: '2026-11-30', valor: 1000 }, { data: '2026-12-31', valor: 2000 }, { data: '2027-01-01', valor: 9999 }]
  assert.deepEqual(sobra(2500, agenda, '2026-12-25'), { contas: 3000, quantidade: 2, livre: -500 })
})
test('conta os dias desde a última conferência', () => {
  assert.equal(diasDesde('2026-12-25', '2026-12-25'), 0)
  assert.equal(diasDesde('2026-11-30', '2026-12-25'), 25)
})

test('sair da tela não apaga investimentos nem a escolha guardada', async () => {
  const { visiveis, guardar } = await import('./painel/regras/dados.js')
  const antigos = ['movimentos', 'cartoes', 'investimentos']
  assert.deepEqual(visiveis(antigos), ['movimentos', 'bancos', 'cartoes'])
  assert.deepEqual(guardar(['movimentos', 'bancos'], antigos), ['movimentos', 'bancos', 'investimentos'])
  assert.deepEqual(visiveis(['metas']), ['metas'])
})
