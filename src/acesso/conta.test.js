import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { avisoConta, contaFicticia, contaNuvem, resumoDe } from './conta.js'

const agora = Date.parse('2026-12-31T12:00:00Z')
test('cancelar mantém o acesso até o fim do período', () => {
  const plano = { situacao: 'ativa', valida_ate: '2027-01-20T12:00:00Z', cancelada_em: null }
  assert.deepEqual(resumoDe(plano, agora), { emDia: true, cancelada: false, texto: 'Assinatura ativa até 20 de janeiro de 2027.' })
  assert.match(resumoDe({ ...plano, cancelada_em: '2026-12-31T12:00:00Z' }, agora).texto, /até 20 de janeiro de 2027/)
  for (const p of [{ ...plano, situacao: 'cancelada' }, { ...plano, valida_ate: '2026-12-30T12:00:00Z' }]) assert.equal(resumoDe(p, agora).emDia, false)
})
test('a simulação dá 7 dias, cancela junto e permite desistir', async () => {
  const c = contaFicticia('pf', () => agora)
  await c.excluir()
  const pedido = await c.ler()
  assert.equal(pedido.excluir_em, '2027-01-07T12:00:00.000Z')
  assert.ok(pedido.assinaturas[0].cancelada_em)
  await c.desistir()
  assert.equal((await c.ler()).excluir_em, null)
})
test('erro do banco nunca passa por sucesso', async () => {
  const c = contaNuvem(Promise.resolve({ rpc: async () => ({ data: null, error: { code: 'PGRST202' } }) }))
  await assert.rejects(c.excluir())
  assert.match(avisoConta({ code: 'PGRST202' }), /não está ligada/)
  assert.match(avisoConta({ message: 'cobranca_externa' }), /atendimento/)
})
// O banco não vai para o repositório público; sem ele, este teste não se aplica.
const pasta = new URL('../../supabase/migrations/', import.meta.url)
test('toda porta da conta confere a sessão antes de qualquer outra coisa', { skip: !existsSync(pasta) }, () => {
  const sql = readFileSync(new URL(readdirSync(pasta).find(f => f.endsWith('_cancelar_e_excluir.sql')), pasta), 'utf8').replaceAll('\r\n', '\n')
  const portas = [...sql.matchAll(/create function public\.conta_(\w+)\(/g)].map(m => m[1])
  assert.deepEqual(portas, ['estado', 'renovacao', 'excluir', 'desistir'])
  for (const n of portas) assert.match(sql, new RegExp(`create function private\\.conta_${n}\\([\\s\\S]*?\\nbegin\\n  perform private\\.exigir_sessao\\(\\);`), n)
})
