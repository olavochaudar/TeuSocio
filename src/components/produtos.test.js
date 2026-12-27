import test from 'node:test'
import assert from 'node:assert/strict'
import { produtos, separar } from './painel/regras/produtos.js'
import { fonteLocal } from './painel/regras/fonte.js'
import { modulos } from './painel/regras/dados.js'

// SINTÉTICO
const item = (id, area, extra) => ({ id, area, tipo: 'saida', nome: id, valor: 100, data: '2026-12-01', categoria: 'Outros', parcelas: 1, pagas: 0, ...extra })
const antigo = {
  itens: [item('p1', 'pessoal'), item('n1', 'negocio'), item('n2', 'negocio', { tipo: 'meta', alvo: 500 }), item('sem')],
  perfil: { nome: 'Ana', email: 'ana@teste.invalid', celular: '', empresa: 'Loja', filtro: 'todos' },
  modulos: [...Object.keys(modulos), 'cartoes', 'investimentos'],
  automatico: { fixos: [{ id: 'f1', area: 'pessoal' }, { id: 'f2', area: 'negocio' }], palavras: [{ id: 'w' }] },
  rotina: { tarefas: [{ id: 't1', area: 'pessoal' }, { id: 't2', area: 'negocio' }], planos: { '2026-12todos': 1, '2026-12negocio': 2, '2026-11todos': 3, '2026-11pessoal': 4 } },
  empresa: { regime: 'mei', equipe: [{ id: 'e' }] }, versaoEmpresa: 1,
}
const memoria = inicial => {
  const mapa = new Map(Object.entries(inicial))
  return { mapa, getItem: k => mapa.get(k) ?? null, setItem: (k, v) => mapa.set(k, v) }
}
const usuario = { id: 'u', email: 'ana@teste.invalid' }

test('a separação não perde nem repete registro', () => {
  const pf = separar(antigo, produtos.pf), pj = separar(antigo, produtos.pj)
  assert.deepEqual(pf.itens.map(i => i.id), ['p1', 'sem'])
  assert.deepEqual(pj.itens.map(i => i.id), ['n1', 'n2'])
  assert.deepEqual([pf.automatico.fixos[0].id, pj.automatico.fixos[0].id], ['f1', 'f2'])
  assert.deepEqual([pf.rotina.tarefas.length, pj.rotina.tarefas.length], [1, 1])
  assert.deepEqual(pf.rotina.planos, { '2026-12pessoal': 1, '2026-11pessoal': 4 })
  assert.deepEqual(pj.rotina.planos, { '2026-12negocio': 2 })
})

test('nada da empresa aparece no pessoal, nem o contrário', () => {
  const pf = separar(antigo, produtos.pf), pj = separar(antigo, produtos.pj)
  assert.equal(pf.empresa, undefined)
  assert.equal(pf.perfil.empresa, undefined)
  assert.equal(pj.empresa.regime, 'mei')
  assert.ok(!pf.modulos.includes('empresa') && !pj.modulos.includes('cotidiano'))
  assert.ok(pj.modulos.includes('metas'), 'quem já tinha meta na empresa continua com a ferramenta')
  assert.ok(!pj.modulos.includes('orcamento'))
})

test('cada produto grava na própria chave e o registro antigo fica intacto', () => {
  const chaveAntiga = 'teusocio:painel:v2:u'
  const texto = JSON.stringify({ ...antigo, versaoFerramentas: 1, versaoRotina: 1, versaoCotidiano: 1, versaoAutomatico: 1 })
  const m = memoria({ [chaveAntiga]: texto })
  const pf = fonteLocal(usuario, produtos.pf, m), pj = fonteLocal(usuario, produtos.pj, m)
  assert.equal(pf.gravar({ ...pf.dados, itens: [] }), '')
  assert.equal(m.mapa.get(chaveAntiga), texto)
  assert.equal(fonteLocal(usuario, produtos.pj, m).dados.itens.length, 2)
  assert.equal(fonteLocal(usuario, produtos.pf, m).dados.itens.length, 0)
  assert.equal(pj.gravar(pj.dados), '')
  assert.deepEqual([...m.mapa.keys()].sort(), [chaveAntiga, 'teusocio:pf:v3:u', 'teusocio:pj:v3:u'].sort())
})

test('duas abas abertas não sobrescrevem uma à outra', () => {
  const m = memoria({})
  const a = fonteLocal(usuario, produtos.pf, m), b = fonteLocal(usuario, produtos.pf, m)
  assert.equal(a.gravar(a.dados), '')
  assert.match(b.gravar(b.dados), /outra aba/)
  assert.equal(a.gravar(a.dados), '')
})

test('dado estragado vira erro, sem apagar nada', () => {
  const m = memoria({ 'teusocio:pf:v3:u': '{"itens":1}' })
  assert.equal(fonteLocal(usuario, produtos.pf, m).erro, true)
  assert.equal(m.mapa.get('teusocio:pf:v3:u'), '{"itens":1}')
})
