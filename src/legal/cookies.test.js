import test from 'node:test'
import assert from 'node:assert/strict'
import { aceitou, acompanhar, escolher, lerEscolha, VERSAO } from './cookies.js'

const memoria = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) } }

test('sem escolha não há autorização; recusar e aceitar ficam guardados', () => {
  const m = memoria()
  assert.equal(lerEscolha(m), '')
  assert.equal(aceitou(m), false)
  let avisos = 0
  const parar = acompanhar(() => avisos++)
  escolher('recusou', m)
  assert.equal(lerEscolha(m), 'recusou')
  assert.equal(aceitou(m), false)
  escolher('aceitou', m)
  assert.equal(aceitou(m), true)
  parar()
  escolher('recusou', m)
  assert.equal(aceitou(m), false)
  assert.equal(avisos, 2)
})
test('valor estranho ou de outra versão não vale como aceite', () => {
  const m = memoria()
  escolher('sim', m)
  assert.equal(lerEscolha(m), '')
  for (const v of ['{', 'null', '"aceitou"', JSON.stringify({ escolha: 'aceitou', versao: VERSAO + 1 })]) {
    m.setItem('teusocio:cookies', v)
    assert.equal(aceitou(m), false, v)
  }
})
