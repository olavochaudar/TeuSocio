// Clientes e fornecedores, com dados SINTÉTICOS.
import test from 'node:test'
import assert from 'node:assert/strict'
import { encontra, historicoDe, linkWhatsApp, organizar, porMes, repetido, somarDias } from './painel/regras/contatos.js'
import { aPagar, deFornecedor, lerEmpresa, porContato } from './painel/regras/empresa.js'
import { produtos } from './painel/regras/produtos.js'
import { diferenca, fonteNuvem } from '../acesso/nuvem.js'

const HOJE = '2026-12-31'
const c = (id, extra) => ({ id, tipo: 'cliente', nome: id, telefone: '', email: '', nota: '', ...extra })
const item = (id, tipo, valor, data, extra) => ({ id, tipo, nome: id, valor, data, area: 'negocio', categoria: 'Vendas', parcelas: 1, pagas: 0, ...extra })

test('busca por nome, detalhe ou telefone, sem acento e em qualquer ordem', () => {
  const p = c('1', { nome: 'Padaria São João', falar: 'Carla', oferece: 'Farinha', telefone: '(11) 98765-4321' })
  for (const b of ['', 'sao joao', 'joão padaria', 'carla', 'FARINHA', '98765', '11 98765']) assert.ok(encontra(p, b), b)
  for (const b of ['pedro', 'padaria pedro', '55555', 'x98765']) assert.ok(!encontra(p, b), b)
})

test('filtros e ordem da lista', () => {
  const contatos = [c('Bia'), c('Ana', { arquivado: true }), c('Caio'), c('Duda'), c('Eva', { arquivado: true })]
  const empresa = lerEmpresa({ empresa: { contatos, receber: [{ id: 'r1', nome: 'x', valor: 500, data: '2026-12-01', contatoId: 'Bia' }, { id: 'r2', nome: 'x', valor: 700, data: '2027-01-10', contatoId: 'Eva' }] } })
  const itens = [item('a', 'entrada', 100, '2026-12-20', { contatoId: 'Bia' }), item('b', 'entrada', 900, '2026-08-01', { contatoId: 'Caio' })]
  const ver = o => organizar(contatos, porContato(empresa, itens, HOJE), { hoje: HOJE, ...o }).map(i => i.id)
  assert.deepEqual(ver({}), ['Bia', 'Caio', 'Duda'])
  assert.deepEqual(ver({ ordem: 'valor' }), ['Caio', 'Bia', 'Duda'])
  assert.deepEqual(ver({ ordem: 'recente' }), ['Bia', 'Caio', 'Duda'])
  assert.deepEqual(ver({ filtro: 'atraso' }), ['Bia'])
  assert.deepEqual(ver({ filtro: 'aberto' }), ['Bia', 'Eva'])
  assert.deepEqual(ver({ filtro: 'parados' }), ['Caio'])
  assert.deepEqual(ver({ filtro: 'arquivados' }), ['Ana', 'Eva'])
})

test('o histórico junta venda recebida, parte e lançamento direto, e mede a pontualidade', () => {
  const ana = c('ana')
  const venda = (id, valor, data) => ({ id, nome: id, valor, data, contatoId: 'ana' })
  const empresa = lerEmpresa({ empresa: { contatos: [ana], receber: [venda('v1', 1000, '2026-11-10'), venda('v2', 2000, '2026-12-05'), venda('v3', 3000, '2027-01-05')] } })
  const itens = [
    item('direto', 'entrada', 400, '2025-10-01', { contatoId: 'ana' }), item('p1', 'entrada', 1000, '2026-11-10', { origem: 'v1' }), item('p2', 'entrada', 2000, '2026-12-08', { origem: 'v2' }),
    item('parte', 'entrada', 500, '2026-12-20', { origem: 'v3', parcial: true }), item('devolvi', 'saida', 50, '2026-12-21', { contatoId: 'ana' }), item('outro', 'entrada', 9, '2026-12-21'),
  ]
  const h = historicoDe(ana, empresa, itens, HOJE)
  assert.deepEqual(h.feitos.map(i => i.id), ['devolvi', 'parte', 'p2', 'p1', 'direto'])
  assert.deepEqual([h.quitados, h.noPrazo, h.vezes, h.media, h.ano, h.ultima, h.primeira], [2, 1, 4, 975, 3500, '2026-12-20', '2025-10-01'])
  assert.deepEqual(h.abertos.map(a => [a.id, a.valor]), [['v3', 2500]])
  assert.deepEqual(porMes(h.feitos).map(([m, l]) => [m, l.length]), [['2026-12', 3], ['2026-11', 1], ['2025-10', 1]])
})

test('no fornecedor, o pagamento herda o contato da conta', () => {
  const f = c('f', { tipo: 'fornecedor' })
  const empresa = lerEmpresa({ empresa: { contatos: [f] } })
  const itens = [item('k', 'conta', 800, '2026-12-10', { contatoId: 'f', pagas: 1 }), item('pg', 'saida', 800, '2026-12-10', { origem: 'k' }), item('k2', 'conta', 300, '2027-01-10', { contatoId: 'f' })]
  const h = historicoDe(f, empresa, itens, HOJE)
  assert.deepEqual([h.feitos.length, h.quitados, h.noPrazo, h.ano], [1, 1, 1, 800])
  assert.deepEqual(h.abertos.map(a => a.id), ['k2'])
})

test('WhatsApp só com celular brasileiro completo ou código do país', () => {
  assert.equal(linkWhatsApp('(11) 98765-4321'), 'https://wa.me/5511987654321')
  assert.equal(linkWhatsApp('5511987654321'), 'https://wa.me/5511987654321')
  assert.equal(linkWhatsApp('+351 912 345 678'), 'https://wa.me/351912345678')
  for (const t of ['', undefined, '98765-4321', '(11) 3333-4444', '123']) assert.equal(linkWhatsApp(t), '', t)
})

test('prazo atravessa o mês, e nome repetido é percebido', () => {
  assert.equal(somarDias('2026-12-31', 28), '2027-01-28')
  const l = [c('1', { nome: 'José' })]
  assert.ok(repetido(l, { tipo: 'cliente', nome: ' jose ' }))
  assert.ok(!repetido(l, { id: '1', tipo: 'cliente', nome: 'José' }) && !repetido(l, { tipo: 'fornecedor', nome: 'José' }))
})

test('os detalhes novos vão nos ajustes, sem mudar a tabela, e voltam iguais', async () => {
  const dados = contatos => ({ itens: [], perfil: {}, empresa: lerEmpresa({ empresa: { contatos } }) })
  const cheio = c('1', { falar: 'Carla', prazo: 15, arquivado: true })
  const m = diferenca(dados([]), dados([cheio]), produtos.pj)
  assert.deepEqual(m.contatos.gravar, [c('1')])
  assert.deepEqual(m.ajustes.empresa.fichas, { 1: { falar: 'Carla', prazo: 15, arquivado: true } })
  assert.equal(diferenca(dados([c('1')]), dados([cheio]), produtos.pj).contatos, undefined)
  const cliente = { from: t => { const q = { select: () => q, eq: () => q, order: () => q, range: () => q, then: r => r({ error: null, data: t === 'pj_contatos' ? [{ ...c('1'), ambiente_id: 'a' }] : t === 'pj_ajustes' ? [{ dados: m.ajustes }] : [] }) }; return q } }
  const f = await fonteNuvem({ cliente, produto: produtos.pj, ambiente: { id: 'a', nome: 'E' }, usuario: {}, leitura: false })
  assert.deepEqual(f.dados.empresa.contatos, [cheio])
  assert.equal(f.dados.empresa.fichas, undefined)
})

test('a tela de fornecedores mostra só as contas de fornecedores', () => {
  const empresa = lerEmpresa({ empresa: { contatos: [c('f', { tipo: 'fornecedor' }), c('cli')] } })
  const itens = [item('farinha', 'conta', 800, '2027-01-10', { contatoId: 'f' }), item('freezer', 'conta', 300, '2027-01-11'), item('apagado', 'conta', 100, '2027-01-12', { contatoId: 'sumiu' })]
  assert.equal(aPagar(itens, HOJE).length, 3)
  assert.deepEqual(deFornecedor(aPagar(itens, HOJE), empresa, itens).map(p => p.id), ['farinha'])
})
