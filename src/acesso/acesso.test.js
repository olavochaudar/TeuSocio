import test from 'node:test'
import assert from 'node:assert/strict'
import { decidir, situacaoDe } from './decidir.js'
import { diferenca, fonteNuvem, paraItem, paraLinha } from './nuvem.js'
import { produtos } from '../components/painel/regras/produtos.js'

// SINTÉTICO
const agora = new Date('2026-12-26T12:00:00Z')
const ambiente = (modalidade, situacao, valida_ate) => ({ id: modalidade, modalidade, nome: 'x', assinatura: situacao && { situacao, valida_ate } })
const emDia = m => ambiente(m, 'ativa', '2027-01-26T00:00:00Z')

test('plano PF não abre o PJ, e o contrário', () => {
  assert.equal(decidir({ ambientes: [emDia('pf')], pagina: '/pj', agora }).tela, 'sem-ambiente')
  assert.equal(decidir({ ambientes: [emDia('pj')], pagina: '/login', agora }).tela, 'sem-ambiente')
  assert.equal(decidir({ ambientes: [emDia('pf'), ambiente('pj')], pagina: '/pj', agora }).tela, 'sem-plano')
  assert.deepEqual(decidir({ ambientes: [emDia('pf')], pagina: '/', agora }).produto, 'pf')
})
test('com os dois planos, a pessoa escolhe, e cada endereço abre o seu', () => {
  const ambientes = [emDia('pf'), emDia('pj')]
  assert.equal(decidir({ ambientes, pagina: '/', agora }).tela, 'escolher')
  const r = decidir({ ambientes, pagina: '/pj', agora })
  assert.deepEqual([r.tela, r.produto, r.outro], ['painel', 'pj', 'pf'])
})
test('assinatura vencida, atrasada, cancelada ou pendente não libera', () => {
  assert.equal(situacaoDe(ambiente('pf', 'ativa', '2026-12-25T00:00:00Z'), agora), 'leitura')
  assert.equal(situacaoDe(ambiente('pf', 'atrasada', '2027-12-25T00:00:00Z'), agora), 'leitura')
  assert.equal(situacaoDe(ambiente('pf', 'cancelada', '2027-12-25T00:00:00Z'), agora), 'leitura')
  assert.equal(situacaoDe(ambiente('pf', 'pendente', null), agora), 'sem-plano')
  assert.equal(situacaoDe(emDia('pf'), agora), 'liberado')
})
test('conta nova abre o produto em que se cadastrou', () => {
  assert.equal(decidir({ ambientes: [], pagina: '/', lembrado: 'pj', agora }).produto, 'pj')
  assert.equal(decidir({ ambientes: [], pagina: '/', lembrado: 'admin', agora }).tela, 'escolher')
})

const compra = { id: 'a', tipo: 'divida', nome: 'Geladeira', valor: 180000, categoria: 'Casa', data: '2026-12-01', parcelas: 6, pagas: 1, area: 'pessoal', cartaoId: 'c', bancoId: null }
test('ir e voltar do banco não perde nenhum campo', () => {
  assert.deepEqual(paraItem(JSON.parse(JSON.stringify(paraLinha(compra))), 'pessoal'), compra)
  assert.equal(paraLinha({ ...compra, tipo: 'cartao', valor: null }).valor_centavos, null)
})
test('só o que mudou é enviado', () => {
  const antes = { itens: [compra, { ...compra, id: 'b' }], perfil: { nome: 'Ana' } }
  assert.equal(diferenca(antes, structuredClone(antes), produtos.pf), null)
  const m = diferenca(antes, { ...antes, itens: [{ ...compra, pagas: 2 }] }, produtos.pf)
  assert.deepEqual([m.registros.gravar.length, m.registros.apagar, 'ajustes' in m], [1, ['b'], false])
  const e = diferenca({ itens: [], perfil: {} }, { itens: [], perfil: {}, empresa: { regime: 'mei', equipe: [{ id: 'e', nome: 'Bia', salario: 1 }], contatos: [], receber: [] } }, produtos.pj)
  assert.deepEqual([e.equipe.gravar[0].salario_centavos, e.ajustes.empresa], [1, { regime: 'mei' }])
})

globalThis.window ??= { addEventListener() {}, removeEventListener() {} }
function clienteFalso(respostaRpc) {
  const chamadas = []
  const consulta = tabela => { chamadas.push(tabela); const q = { select: () => q, eq: () => q, order: () => q, range: () => q, then: (ok, nok) => Promise.resolve({ data: [], error: null }).then(ok, nok) }; return q }
  return { chamadas, from: consulta, rpc: async (nome, corpo) => { chamadas.push(nome); chamadas.corpo = corpo; return { error: respostaRpc } } }
}
const abrir = (cliente, produto, leitura = false) => fonteNuvem({ cliente, produto, leitura, ambiente: { id: 'amb', nome: 'Loja' }, usuario: { id: 'u' } })
test('o PF só consulta tabelas do PF, e o PJ só as do PJ', async () => {
  for (const p of ['pf', 'pj']) {
    const cliente = clienteFalso(null)
    const fonte = await abrir(cliente, produtos[p])
    assert.equal(fonte.gravar({ ...fonte.dados, itens: [compra] }), '')
    await new Promise(r => setTimeout(r))
    assert.ok(cliente.chamadas.length >= 3 && cliente.chamadas.every(c => c.startsWith(p + '_') || c === 'salvar_' + p), cliente.chamadas.join())
  }
})
test('falha ao salvar avisa e bloqueia novas alterações; assinatura vencida nem tenta', async () => {
  const fonte = await abrir(clienteFalso({ code: '42501' }), produtos.pf)
  let aviso = ''
  fonte.aoFalhar(m => { aviso = m })
  assert.equal(fonte.gravar({ ...fonte.dados, itens: [compra] }), '')
  await new Promise(r => setTimeout(r))
  assert.match(aviso, /não foi salva/)
  assert.match(fonte.gravar(fonte.dados), /não foi salva/)
  const cliente = clienteFalso(null)
  const vencida = await abrir(cliente, produtos.pf, true)
  assert.match(vencida.gravar({ ...vencida.dados, itens: [compra] }), /assinatura/)
  assert.ok(!cliente.chamadas.includes('salvar_pf'))
})

test('parcela, centro e anexos da venda vão nos ajustes e a tabela de vendas não muda', () => {
  const venda = { id: 'v', nome: 'Venda SINTÉTICA', valor: 100, data: '2026-12-01', contatoId: null }
  const com = receber => ({ itens: [], perfil: {}, empresa: { regime: '', equipe: [], contatos: [], receber } })
  const m = diferenca(com([]), com([{ ...venda, numero: 1, parcelas: 3, centro: 'Loja' }]), produtos.pj)
  assert.deepEqual(Object.keys(m.receber.gravar[0]).sort(), ['contato_id', 'data', 'id', 'nome', 'valor_centavos'])
  assert.deepEqual(m.ajustes.empresa.vendas, { v: { centro: 'Loja', numero: 1, parcelas: 3 } })
  // Venda simples não cria ajuste nenhum.
  assert.equal(diferenca(com([]), com([venda]), produtos.pj).ajustes, undefined)
})

test('ler da nuvem devolve a venda com os detalhes e conferir filtra pela empresa e pela venda', async () => {
  const filtros = []
  const tabelas = {
    pj_ajustes: [{ dados: { perfil: {}, modulos: [], empresa: { regime: 'mei', vendas: { v: { centro: 'Loja', numero: 1, parcelas: 3 } } } } }],
    pj_a_receber: [{ id: 'v', nome: 'V', valor_centavos: 100, data: '2026-12-01', contato_id: null }],
  }
  const cliente = { from(tabela) {
    const q = { select: () => q, order: () => q, range: () => q, eq: (c, v) => { filtros.push([tabela, c, v]); return q }, then: (r, e) => Promise.resolve({ data: tabelas[tabela] ?? [], error: null }).then(r, e) }
    return q
  } }
  const f = await fonteNuvem({ cliente, produto: produtos.pj, ambiente: { id: 'amb', nome: 'E' }, usuario: {}, leitura: false })
  assert.deepEqual(f.dados.empresa.receber[0], { id: 'v', nome: 'V', valor: 100, data: '2026-12-01', contatoId: null, centro: 'Loja', numero: 1, parcelas: 3 })
  assert.equal(f.dados.empresa.vendas, undefined)
  filtros.length = 0
  await f.conferir('v')
  assert.deepEqual(filtros, [['pj_registros', 'ambiente_id', 'amb'], ['pj_registros', 'detalhes->>origem', 'v']])
})
