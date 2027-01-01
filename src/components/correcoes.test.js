// Falhas achadas na revisão de 2027-01-01. Dados SINTÉTICOS.
import test from 'node:test'
import assert from 'node:assert/strict'
import { conferir, vincular } from './painel/regras/contas.js'
import { saldoBanco } from './painel/regras/bancos.js'
import { calcular, desfazerPagamento, ultimoPagamento } from './painel/regras/motor.js'
import { resumir, saldoEmCentavos } from './painel/regras/financas.js'
import { lerExtrato } from './painel/regras/extrato.js'
import { produtos } from './painel/regras/produtos.js'
import { fonteNuvem, juntar, paraItem, paraLinha } from '../acesso/nuvem.js'

globalThis.window ??= { addEventListener() {}, removeEventListener() {} }
const banco = { id: 'b', tipo: 'banco', nome: 'Conta', valor: 10000, categoria: 'Outros', data: '2026-12-01', parcelas: 1, pagas: 0, area: 'pessoal' }
const hoje = '2027-01-01'
const mov = (id, tipo, valor, data, mais) => ({ id, tipo, nome: id, valor, data, categoria: 'Outros', area: 'pessoal', bancoId: 'b', ...mais })

test('conta que começa no vermelho é aceita pelo banco e volta igual', () => {
  const todos = [banco, mov('e', 'entrada', 15000, '2026-12-10')]
  const acertada = conferir(banco, todos, 10000, hoje, false).find(i => i.id === 'b')
  assert.equal(acertada.valor, -5000)
  const linha = JSON.parse(JSON.stringify(paraLinha(acertada)))
  assert.equal(linha.valor_centavos, 0)
  assert.deepEqual(paraItem(linha, 'pessoal'), acertada)
  const positiva = { ...acertada, valor: 300 }
  assert.deepEqual(paraItem(JSON.parse(JSON.stringify(paraLinha(positiva))), 'pessoal'), positiva)
})
test('saldo digitado pode ser zero ou negativo', () => {
  for (const [texto, valor] of [['-50,00', -5000], ['− 1.250,30', -125030], ['0', 0], ['-0,00', 0], ['12,5', 1250], ['abc', null], ['', null]]) assert.ok(saldoEmCentavos(texto) === valor || saldoEmCentavos(texto) + 0 === valor, texto)
})
test('lançamento futuro não entra no saldo de hoje, nem ao conferir ou ligar', () => {
  const todos = [banco, mov('f', 'entrada', 10000, '2027-02-01')]
  assert.equal(saldoBanco(banco, todos, hoje), 10000)
  assert.equal(calcular(todos, '2027-01', hoje).ativos, 10000)
  const certo = conferir(banco, todos, 10000, hoje, false)
  assert.equal(certo.find(i => i.id === 'b').valor, 10000)
  const soltos = [banco, mov('f', 'entrada', 10000, '2027-02-01', { bancoId: null }), mov('p', 'saida', 700, '2026-12-20', { bancoId: null })]
  const ligados = vincular(['f', 'p'], banco, soltos, true, hoje)
  assert.equal(saldoBanco(ligados.find(i => i.id === 'b'), ligados, hoje), 10000)
})
test('tirar o pagamento reabre a conta, e só o mais recente sai', () => {
  const conta = { id: 'c', tipo: 'conta', nome: 'Farinha', valor: 900, data: '2026-12-05', pagas: 1, parcelas: 1 }
  const pago = mov('p', 'saida', 900, '2026-12-05', { origem: 'c' })
  const depois = desfazerPagamento(pago, [pago, conta])
  assert.deepEqual(depois, [{ ...conta, pagas: 0 }])
  const parte = { ...pago, parcial: true, parcela: 1 }
  assert.equal(desfazerPagamento(parte, [parte, { ...conta, pagas: 0 }])[0].pagas, 0)
  assert.equal(desfazerPagamento({ ...pago, origem: 'venda' }, [pago, conta]), null)
})
test('no cartão, desfaz a última parcela mesmo com registros antigos fora de ordem', () => {
  const compra = { id: 'g', tipo: 'divida', nome: 'Geladeira', valor: 300, data: '2026-10-01', parcelas: 3, pagas: 2, cartaoId: 'k' }
  const [um, dois] = [1, 2].map(n => mov('s' + n, 'saida', 100, '2026-12-01', { nome: 'Geladeira · ' + n + '/3', origem: 'g' }))
  assert.equal(ultimoPagamento(compra, [um, dois, compra]).id, 's2')
  assert.equal(desfazerPagamento(um, [um, dois, compra]), null)
  assert.equal(desfazerPagamento(dois, [um, dois, compra]).at(-1).pagas, 1)
})
test('CSV com quebra de linha entre aspas e valor zero não derrubam a tela', () => {
  const itens = lerExtrato('Data;Descrição;Valor\r\n05/03/2026;"Loja\r\ncentro";-10,00\r\n06/03/2026;Venda;20,00')
  assert.deepEqual(itens.map(i => [i.nome, i.valor]), [['Loja centro', 1000], ['Venda', 2000]])
  assert.throws(() => lerExtrato('Data;Descrição;Valor\n05/03/2026;"Loja;-10,00'), /Aspas/)
  assert.equal(resumir([{ tipo: 'entrada', valor: 0 }]).saldo, 0)
})

// Supabase de mentira: guarda os ajustes e falha nas primeiras `falhas` gravações.
function servidor({ falhas = 0, erro = { message: 'TypeError: Failed to fetch', code: '' }, semTarefas } = {}) {
  const s = { dados: undefined, gravados: [], tentativas: 0 }
  const from = tabela => {
    const resposta = () => tabela === 'pj_tarefas' && semTarefas ? { data: null, error: { code: 'PGRST205' } }
      : { data: tabela.endsWith('_ajustes') && s.dados ? [{ dados: structuredClone(s.dados) }] : [], error: null }
    const q = { select: () => q, eq: () => q, order: () => q, range: () => q, then: (a, b) => Promise.resolve(resposta()).then(a, b) }
    return q
  }
  const rpc = async (_n, { p_mudancas }) => {
    if (s.tentativas++ < falhas) return { error: erro, status: 0 }
    s.gravados.push(p_mudancas)
    if (p_mudancas.ajustes) s.dados = structuredClone(p_mudancas.ajustes)
    return { error: null, status: 204 }
  }
  return Object.assign(s, { cliente: { from, rpc } })
}
const abrir = (s, produto = 'pf') => fonteNuvem({ cliente: s.cliente, produto: produtos[produto], ambiente: { id: 'amb', nome: 'X' }, usuario: { id: 'u' }, leitura: false, esperas: [1, 1, 1] })
const pausa = () => new Promise(r => setTimeout(r, 40))

test('queda rápida da internet: tenta de novo e grava uma vez', async () => {
  const s = servidor({ falhas: 2 })
  const f = await abrir(s)
  let aviso = ''
  f.aoFalhar(m => { aviso = m })
  f.gravar({ ...f.dados, itens: [banco] })
  await pausa()
  assert.deepEqual([s.tentativas, s.gravados.length, aviso], [3, 1, ''])
})
test('sem internet de verdade avisa, e recusa do banco não é repetida', async () => {
  for (const [opcoes, vezes] of [[{ falhas: 99 }, 4], [{ falhas: 99, erro: { code: '42501' } }, 1]]) {
    const s = servidor(opcoes)
    const f = await abrir(s)
    let aviso = ''
    f.aoFalhar(m => { aviso = m })
    f.gravar({ ...f.dados, itens: [banco] })
    await pausa()
    assert.equal(s.tentativas, vezes)
    assert.match(aviso, /não foi salva/)
  }
})
test('dois aparelhos mudam ajustes diferentes e nenhum se perde', async () => {
  const s = servidor()
  s.dados = { perfil: { nome: 'Ana', cor: 'verde' }, modulos: ['metas'] }
  const [a, b] = [await abrir(s), await abrir(s)]
  a.gravar({ ...a.dados, perfil: { ...a.dados.perfil, nome: 'Ana Maria' } })
  await pausa()
  b.gravar({ ...b.dados, perfil: { ...b.dados.perfil, cor: 'azul' }, modulos: ['metas', 'bancos'] })
  await pausa()
  assert.deepEqual([s.dados.perfil.nome, s.dados.perfil.cor, s.dados.modulos], ['Ana Maria', 'azul', ['metas', 'bancos']])
  assert.deepEqual(juntar({ a: 1, b: 2 }, { b: 2 }, { a: 1, b: 2, c: 3 }), { b: 2, c: 3 })
})
test('empresa abre sem a tabela de tarefas e não finge que guardou uma', async () => {
  const s = servidor({ semTarefas: true })
  const f = await abrir(s, 'pj')
  assert.equal(f.correio, undefined)
  const tarefa = { id: 't', titulo: 'X', data: hoje }
  assert.match(f.gravar({ ...f.dados, empresa: { ...f.dados.empresa, tarefas: [tarefa] } }), /não estão ligadas/)
  assert.equal(f.gravar({ ...f.dados, itens: [{ ...banco, area: 'negocio' }] }), '')
  await pausa()
  assert.equal(s.gravados.length, 1)
})
