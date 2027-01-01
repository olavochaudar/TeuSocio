import test from 'node:test'
import assert from 'node:assert/strict'
import { conferirAcesso } from './vigia.js'

const nunca = () => { throw new Error('não deveria conferir a sessão') }
test('sem novidade não mostra nada; com outro aparelho ou tentativa, avisa', async () => {
  assert.deepEqual(await conferirAcesso({ buscar: async () => ({ ate: 'x', aparelhos: [], tentativa: null }), encerrada: nunca }), { avisos: null })
  const novo = { ate: 'x', aparelhos: [{ id: '1' }], tentativa: null }
  assert.deepEqual(await conferirAcesso({ buscar: async () => novo, encerrada: nunca }), { avisos: novo })
  const t = { ate: 'x', aparelhos: [], tentativa: '2027-01-01T00:00:00Z' }
  assert.deepEqual(await conferirAcesso({ buscar: async () => t, encerrada: nunca }), { avisos: t })
})
test('só fecha a conta quando o servidor confirma que este aparelho saiu', async () => {
  const falha = code => async () => { throw { code } }
  assert.deepEqual(await conferirAcesso({ buscar: falha('42501'), encerrada: async () => true }), { saiu: true })
  assert.deepEqual(await conferirAcesso({ buscar: falha('42501'), encerrada: async () => false }), {})
  assert.deepEqual(await conferirAcesso({ buscar: falha(''), encerrada: nunca }), {})
  assert.deepEqual(await conferirAcesso({ buscar: falha('PGRST202'), encerrada: async () => { throw new Error() } }), {})
})
