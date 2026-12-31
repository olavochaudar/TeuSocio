import test from 'node:test'
import assert from 'node:assert/strict'
import { mascararEmail, passar, relogio, segurar, soltar, soNumeros } from './codigo.js'

test('código colado com espaço, traço ou texto vira só os 6 números', () => {
  assert.equal(soNumeros('482 913'), '482913')
  assert.equal(soNumeros('Seu código: 482-913'), '482913')
  assert.equal(soNumeros('48291377'), '482913')
  assert.equal(soNumeros('abc'), '')
})
test('e-mail mascarado mantém o começo e o domínio', () => {
  assert.equal(mascararEmail('ana.souza@gmail.com'), 'an•••@gmail.com')
  assert.equal(mascararEmail('ana@gmail.com'), 'a•••@gmail.com')
  assert.equal(mascararEmail('sem-arroba'), '')
})
test('contagem do reenvio', () => {
  assert.equal(relogio(60), '1:00')
  assert.equal(relogio(9), '0:09')
})
test('a troca de tela espera a confirmação e sai na ordem', () => {
  const feito = []
  passar(() => feito.push('direto'))
  segurar()
  passar(() => feito.push(1))
  passar(() => feito.push(2))
  assert.deepEqual(feito, ['direto'])
  soltar()
  soltar()
  passar(() => feito.push(3))
  assert.deepEqual(feito, ['direto', 1, 2, 3])
})
