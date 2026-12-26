import test from 'node:test'
import assert from 'node:assert/strict'
import { objetoDe } from './painel/regras/objetos.js'

test('contas da casa têm desenhos diferentes', () => {
  assert.deepEqual(['Internet', 'Energia elétrica', 'Conta de água', 'Gás', 'Aluguel'].map(objetoDe), ['internet', 'energia', 'agua', 'gas', 'aluguel'])
})
test('nomes parecidos não se confundem', () => {
  assert.equal(objetoDe('Gasolina'), 'combustivel')
  assert.equal(objetoDe('Seguro do carro'), 'seguro')
  assert.equal(objetoDe('Supermercado'), 'mercado')
  assert.equal(objetoDe('Mercado Livre'), undefined)
  assert.equal(objetoDe('Casaco'), undefined)
})
test('nome vazio ou desconhecido fica com o desenho da categoria', () => {
  assert.equal(objetoDe(''), undefined)
  assert.equal(objetoDe(undefined), undefined)
  assert.equal(objetoDe('Presente da Ana'), undefined)
})
