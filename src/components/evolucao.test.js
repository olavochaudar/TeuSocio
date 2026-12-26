import test from 'node:test'
import assert from 'node:assert/strict'
import { evolucaoDoSaldo } from './painel/regras/evolucao.js'
import { saldoBanco } from './painel/regras/bancos.js'

const banco = { id: 'b', tipo: 'banco', valor: 10000 }
const mov = (tipo, valor, data, resto) => ({ tipo, valor, data, bancoId: 'b', ...resto })
const todos = [mov('entrada', 5000, '2026-11-20'), mov('saida', 2000, '2026-12-03'), mov('entrada', 700, '2026-12-03'),
  mov('transferencia', 1000, '2026-12-05', { destinoId: 'c' }), mov('transferencia', 300, '2026-12-06', { bancoId: 'c', destinoId: 'b' }), mov('saida', 9999, '2026-12-04', { bancoId: 'c' })]

test('evolução do saldo parte do mês anterior e termina no saldo atual', () => {
  const { inicio, pontos } = evolucaoDoSaldo(banco, todos, '2026-12', '2026-12-10')
  assert.equal(inicio, 15000)
  assert.deepEqual(pontos, [15000, 15000, 13700, 13700, 12700, 13000, 13000, 13000, 13000, 13000])
  assert.equal(pontos.at(-1), saldoBanco(banco, todos))
})
test('mês passado vai até o último dia e registro futuro entra na curva', () => {
  assert.equal(evolucaoDoSaldo(banco, todos, '2026-11', '2026-12-10').pontos.length, 30)
  assert.equal(evolucaoDoSaldo(banco, todos, '2026-12', '2026-12-04').pontos.length, 6)
})
