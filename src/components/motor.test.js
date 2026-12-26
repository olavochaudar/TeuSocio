import assert from 'node:assert/strict'
import test from 'node:test'
import { calcular, parcelasDe, restante } from './painel/regras/motor.js'

const divida = { tipo: 'divida', id: 'd', nome: 'Mesa', valor: 10001, parcelas: 3, pagas: 1, data: '2024-01-31' }
const conta = { tipo: 'conta', id: 'c', nome: 'Água', valor: 1200, data: '2024-03-15' }

test('centavos extras nas primeiras parcelas, com fevereiro bissexto', () => {
  assert.deepEqual(parcelasDe(divida), [
    { id: 'd', nome: 'Mesa', numero: 1, parcelas: 3, valor: 3334, data: '2024-01-31' },
    { id: 'd', nome: 'Mesa', numero: 2, parcelas: 3, valor: 3334, data: '2024-02-29' },
    { id: 'd', nome: 'Mesa', numero: 3, parcelas: 3, valor: 3333, data: '2024-03-31' },
  ])
  assert.equal(restante(divida), 6667)
  assert.equal(restante(conta), 1200)
  assert.equal(restante({ ...conta, pagas: 1 }), 0)
})

test('datas sem deriva após fevereiro e virada de ano', () => {
  const datas = data => parcelasDe({ ...divida, data }).map(p => p.data)
  assert.deepEqual(datas('2025-01-30'), ['2025-01-30', '2025-02-28', '2025-03-30'])
  assert.deepEqual(datas('2025-02-28'), ['2025-02-28', '2025-03-31', '2025-04-30'])
  assert.deepEqual(datas('2026-12-31'), ['2026-12-31', '2027-01-31', '2027-02-28'])
})

test('fluxo mensal, patrimônio, gastos e atrasos são independentes', () => {
  const itens = [
    divida, conta, { ...conta, id: 'outra', pagas: 1 },
    { tipo: 'ativo', valor: 15000 }, { tipo: 'passivo', valor: 500 },
    { tipo: 'meta', valor: 900 }, { tipo: 'limite', valor: 600 },
    { tipo: 'entrada', data: '2024-03-01', valor: 10000 },
    { tipo: 'saida', data: '2024-02-29', valor: 3400 },
    { tipo: 'saida', data: '2024-03-05', valor: 1200, categoria: 'Casa' },
    { tipo: 'saida', data: '2024-03-07', valor: 100, categoria: 'Outros' },
    { tipo: 'saida', data: '2024-03-31', valor: 50, categoria: 'Casa' },
  ]
  assert.deepEqual(calcular(itens, '2024-03', '2024-03-15'), {
    entradas: 10000, saidas: 1350, saldo: 8650, ativos: 15000, passivos: 8367, liquido: 6633,
    dividas: 6667, pendente: 4533, vencidos: 3334,
    agenda: [
      { ...parcelasDe(divida)[1], atrasada: true },
      { ...parcelasDe(conta)[0], atrasada: false },
      { ...parcelasDe(divida)[2], atrasada: false },
    ],
    gastos: [{ categoria: 'Casa', valor: 1250 }, { categoria: 'Outros', valor: 100 }],
  })
})

test('quitação remove a obrigação sem produzir saída fictícia', () => {
  assert.deepEqual(calcular([{ ...divida, pagas: 3 }], '2024-03', '2024-03-15'),
    calcular([], '2024-03', '2024-03-15'))
})

test('total restante independe do número de parcelas e do arredondamento', () => {
  for (const valor of [125, 9999, Number.MAX_SAFE_INTEGER]) {
    for (let parcelas = 1; parcelas <= 60; parcelas++) {
      const item = { ...divida, valor, parcelas }
      const todas = parcelasDe(item)
      for (let pagas = 0; pagas <= parcelas; pagas++) {
        const total = todas.slice(pagas).reduce((soma, p) => soma + p.valor, 0)
        assert.equal(restante({ ...item, pagas }), total)
      }
    }
  }
})

test('rejeita centavos fracionários, parcelas inválidas e totais inseguros', () => {
  assert.throws(() => restante({ ...divida, valor: 1.5 }), RangeError)
  assert.throws(() => restante({ ...divida, parcelas: 0 }), RangeError)
  assert.throws(() => restante({ ...divida, pagas: 4 }), RangeError)
  assert.throws(() => calcular([{ tipo: 'ativo', valor: Number.MAX_SAFE_INTEGER },
    { tipo: 'ativo', valor: 1 }], '2025-01', '2025-01-15'), RangeError)
})
