import test from 'node:test'
import assert from 'node:assert/strict'
import { VERSAO_TEXTO, criarBancoFicticio } from './painel/regras/bancoFicticio.js'

// SINTÉTICO: nenhum dado vem de banco real.
function preparar() {
  const guardado = new Map()
  const relogio = { agora: new Date('2026-12-26T12:00:00') }
  const memoria = { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) }
  const api = criarBancoFicticio(memoria, () => new Date(relogio.agora))
  const conectar = async itemId => api.concluir({ ...await api.iniciar({ aceite: true, versaoTexto: VERSAO_TEXTO }), itemId })
  return { api, conectar, relogio, guardado }
}

test('sem autorização marcada, nada começa', async () => {
  const { api } = preparar()
  await assert.rejects(api.iniciar({ aceite: false, versaoTexto: VERSAO_TEXTO }), /autorização/)
  await assert.rejects(api.concluir({ intencao: 'inventada', itemId: 'pessoal' }), /venceu/)
  assert.deepEqual(await api.carregar(), { conexoes: [], faturas: [], lancamentos: [] })
})

test('conectar traz lançamentos e faturas em centavos inteiros, sem saldo nem número de conta', async () => {
  const { api, conectar, guardado } = preparar()
  await conectar('pessoal')
  const { conexoes, faturas, lancamentos } = await api.carregar()
  assert.equal(conexoes.length, 1)
  assert.ok(faturas.every(f => Number.isInteger(f.total_centavos)))
  assert.ok(lancamentos.every(l => Number.isInteger(l.valor_centavos) && l.valor_centavos > 0))
  assert.equal(lancamentos[0].data, '2026-12-26')
  assert.doesNotMatch([...guardado.values()].join(), /saldo|senha|limite|cpf|cnpj/i)
})

test('a mesma conta não entra duas vezes e a autorização serve uma vez só', async () => {
  const { api, conectar } = preparar()
  const { intencao } = await api.iniciar({ aceite: true, versaoTexto: VERSAO_TEXTO })
  await api.concluir({ intencao, itemId: 'pessoal' })
  await assert.rejects(api.concluir({ intencao, itemId: 'empresa' }), /venceu/)
  await assert.rejects(conectar('pessoal'), /já está conectada/)
})

test('atualizar confirma o pendente e não repete lançamentos', async () => {
  const { api, conectar, relogio } = preparar()
  await conectar('pessoal')
  const antes = await api.carregar()
  const { id } = antes.conexoes[0]
  assert.equal((await api.sincronizar(id)).resultado, 'atualizada')
  const depois = await api.carregar()
  assert.equal(depois.lancamentos.length, antes.lancamentos.length + 1)
  assert.equal(depois.lancamentos.find(l => l.descricao === 'Padaria Exemplo').situacao, 'confirmada')
  assert.equal((await api.sincronizar(id)).resultado, 'recente')
  relogio.agora = new Date('2026-12-26T12:06:00')
  assert.equal((await api.sincronizar(id)).resultado, 'atualizada')
  const { lancamentos } = await api.carregar()
  assert.equal(lancamentos.length, depois.lancamentos.length)
  assert.equal(new Set(lancamentos.map(l => l.id)).size, lancamentos.length)
})

test('desconectar apaga só os dados daquela conta', async () => {
  const { api, conectar } = preparar()
  await conectar('pessoal')
  await conectar('empresa')
  const { conexoes } = await api.carregar()
  assert.equal((await api.desconectar(conexoes[0].id)).revogacao, 'concluida')
  const resto = await api.carregar()
  assert.equal(resto.conexoes.length, 1)
  assert.ok([...resto.faturas, ...resto.lancamentos].every(i => i.banco === 'Banco Fictício Empresas'))
  await assert.rejects(api.sincronizar(conexoes[0].id), /desconectada/)
})
