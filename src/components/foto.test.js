import test from 'node:test'
import assert from 'node:assert/strict'
import { erroArquivo, fotoValida, mover, recorte } from './painel/regras/foto.js'

test('o recorte fica sempre dentro da foto', () => {
  assert.deepEqual(recorte(800, 600, { x: .5, y: .5, zoom: 1 }), { lado: 600, x: 100, y: 0 })
  const perto = recorte(800, 600, { x: 1, y: 1, zoom: 2 })
  assert.deepEqual([perto.x + perto.lado, perto.y + perto.lado], [800, 600])
})

test('arrastar acompanha o dedo e para na borda', () => {
  const meio = { x: .5, y: .5, zoom: 1 }
  const a = mover(800, 600, meio, .1, .1)
  assert.equal(Math.round(recorte(800, 600, a).x), 40)
  assert.equal(a.y, .5)
  assert.equal(mover(800, 600, meio, -5, 0).x, 1)
})

test('só aceita foto comum e só mostra imagem gerada pelo app', () => {
  assert.equal(erroArquivo({ type: 'image/png', size: 10 }), '')
  assert.ok(erroArquivo({ type: 'image/svg+xml', size: 10 }))
  assert.ok(erroArquivo({ type: 'image/jpeg', size: 16 * 1024 * 1024 }))
  assert.ok(fotoValida('data:image/jpeg;base64,AAAA'))
  for (const ruim of ['https://site.invalid/a.jpg', 'data:image/svg+xml;base64,AAAA', 'javascript:alert(1)', null, {}]) assert.equal(fotoValida(ruim), '')
})
