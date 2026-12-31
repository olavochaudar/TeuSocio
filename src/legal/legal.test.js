import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { campos, ehProvisoria, faltando, prontas, publicar } from './campos.js'
import { emTexto, lerSecoes, partes } from './leitura.js'
import { paginas } from './paginas.js'
import { documentos } from './textos.js'

const cheios = Object.fromEntries(Object.entries(campos).map(([id, c]) => [id, { ...c, valor: 'SINTÉTICO ' + id }]))

test('basta um campo vazio para o texto não ser o definitivo', () => {
  assert.equal(prontas(cheios), true)
  for (const [id, c] of Object.entries(cheios)) assert.equal(prontas({ ...cheios, [id]: { ...c, valor: ' ' } }), !!c.opcional, id)
  assert.deepEqual(faltando(cheios), [])
})
test('a publicação obedece à trava', async () => {
  const { default: config } = await import('../../vite.config.js')
  assert.equal(config({ command: 'build' }).define.__PAGINAS_LEGAIS__, String(publicar()))
  assert.match(readFileSync(new URL('../App.jsx', import.meta.url), 'utf8'), /const PaginaLegal = __PAGINAS_LEGAIS__ \?/)
})
test('os quatro documentos existem e os links entre eles funcionam', () => {
  assert.deepEqual(documentos.map(({ rota, curto }) => ({ rota, curto })), paginas)
  const ids = Object.fromEntries(documentos.map(d => {
    const s = lerSecoes(d.texto)
    const lista = [...s.map(x => x.id), ...s.flatMap(x => x.blocos).filter(b => b.id).map(b => b.id)]
    assert.equal(new Set(lista).size, lista.length, d.rota)
    return [d.rota, lista]
  }))
  for (const d of documentos) {
    const links = [...d.texto.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]).concat((d.atalhos || []).map(a => a[1]))
    for (const l of links.filter(l => !l.startsWith('https://'))) {
      const [rota, id] = l.split('#')
      assert.ok(ids[rota || d.rota], l)
      if (id) assert.ok(ids[rota || d.rota].includes(id), l)
    }
  }
})
test('todo campo citado existe e a cópia completa não tem sobra de rascunho', () => {
  for (const d of documentos) {
    for (const [, id] of (d.abertura + d.texto).matchAll(/\{\{\??(\w+)\}\}/g)) assert.ok(campos[id], id)
    const copia = emTexto(d, cheios)
    assert.doesNotMatch(copia, /\{\{|\*\*|\]\(|A preencher|\[|minuta|checklist|prompt/i, d.rota)
    assert.ok(copia.length > 1500)
  }
})
test('a versão provisória não mostra campo vazio e se apresenta como provisória', () => {
  const vazios = Object.fromEntries(Object.entries(campos).map(([id, c]) => [id, { ...c, valor: '' }]))
  assert.equal(ehProvisoria(vazios), true)
  assert.equal(ehProvisoria(cheios), false)
  for (const lista of [campos, vazios]) for (const d of documentos) {
    const copia = emTexto(d, lista)
    assert.doesNotMatch(copia, /\{\{|\*\*|A preencher|\[|CNPJ/, d.rota)
    assert.match(copia, /Versão provisória/)
  }
})
test('sem encarregado, a frase some; e-mail vira link', () => {
  const [{ blocos }] = lerSecoes('## A\n{{?encarregado}} Contato: {{encarregado}}\nFim', { encarregado: { valor: '' } })
  assert.deepEqual(blocos, [{ tipo: 'texto', texto: 'Fim' }])
  assert.equal(partes('{{x}}', { x: { rotulo: 'X', valor: 'a@exemplo.com' } })[0].href, 'mailto:a@exemplo.com')
  assert.equal(partes('{{x}}', { x: { rotulo: 'X', valor: '' } })[0].tipo, 'pendente')
})
