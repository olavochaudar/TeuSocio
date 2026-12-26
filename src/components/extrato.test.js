import assert from 'node:assert/strict'
import test from 'node:test'
import { lerExtrato, sugerir } from './painel/regras/extrato.js'

test('sugere categorias por palavra inteira', () => {
  assert.equal(sugerir('Imposto de renda'), 'Impostos')
  assert.equal(sugerir('Posto Shell'), 'Transporte')
  assert.equal(sugerir('UBER *TRIP'), 'Transporte')
  assert.equal(sugerir('Hotel em Uberlândia'), 'Outros')
  assert.equal(sugerir('Recurso de multa'), 'Outros')
  assert.equal(sugerir('Conta de água'), 'Casa')
  assert.equal(sugerir('Supermercado'), 'Alimentação')
})

test('lê extrato com ponto e vírgula, sinais e aspas', () => {
  const itens = lerExtrato('\uFEFFData;Descrição;Valor\r\n05/03/2026;"Loja; centro";-1.234,56\r\n2026-03-06;Venda;R$ 80,00\r\n')
  assert.deepEqual(itens.map(({ nome, valor, data, tipo }) => ({ nome, valor, data, tipo })), [
    { nome: 'Loja; centro', valor: 123456, data: '2026-03-05', tipo: 'saida' },
    { nome: 'Venda', valor: 8000, data: '2026-03-06', tipo: 'entrada' },
  ])
  assert.throws(() => lerExtrato('Data;Descrição;Valor\n31/02/2026;Erro;-10,00'), /registro 1/)
})
