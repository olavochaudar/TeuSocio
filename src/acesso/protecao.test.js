import assert from 'node:assert/strict'
import test from 'node:test'
import { avisoEspera, erroSenha, espera, limparFalhas, registrarFalha, REGRA_SENHA } from './protecao.js'

const memoria = () => {
  const m = new Map()
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }
}

test('senha: exige tamanho, letra e número, e recusa as fáceis', () => {
  assert.equal(erroSenha(''), 'Crie uma senha.')
  for (const s of ['abc123', 'abcdefghijkl', '1029384756']) assert.equal(erroSenha(s), REGRA_SENHA)
  for (const s of ['minhasenha99', 'abc12345678', 'aaaaaaaaaa11']) assert.match(erroSenha(s), /fácil/)
  assert.match(erroSenha('marina2026xy', { nome: 'Marina Souza' }), /nome/)
  assert.match(erroSenha('contato.loja77', { email: 'contato.loja@exemplo.com' }), /nome/)
  assert.match(erroSenha('aé1'.repeat(20)), /mais curta/)
  assert.equal(erroSenha('barco verde 42', { nome: 'Ana Lu', email: 'ana@exemplo.com' }), '')
})

test('login: a pausa começa no quinto erro e cresce até 15 minutos', () => {
  const m = memoria()
  let agora = 1e12
  for (let i = 0; i < 4; i++) registrarFalha(m, agora)
  assert.equal(espera(m, agora), 0)
  for (const segundos of [60, 300, 900, 900]) {
    registrarFalha(m, agora)
    assert.equal(espera(m, agora), segundos)
    agora += segundos * 1000
    assert.equal(espera(m, agora), 0)
  }
  registrarFalha(m, agora)
  limparFalhas(m)
  assert.equal(espera(m, agora), 0)
  assert.match(avisoEspera(60), /1 minuto\./)
  assert.match(avisoEspera(61), /2 minutos\./)
})

test('login: registro estragado ou de relógio adiantado não prende ninguém', () => {
  const m = memoria()
  for (const lixo of ['x', 'null', '{"falhas":9}', '{"falhas":9,"ultima":9e15,"ate":9e15}']) {
    m.setItem('teusocio:tentativas', lixo)
    assert.equal(espera(m, 1e12), 0)
  }
})
