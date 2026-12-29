import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { nomeAparelho } from './aparelho.js'
import { LIMITE_PARADO, ligarSaida, marcarUso, parado, saiSozinho } from './ocioso.js'

const memoria = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) } }

test('sair sozinho só age em quem ligou e depois do prazo', () => {
  const m = memoria()
  marcarUso(m, 0)
  assert.equal(parado(m, LIMITE_PARADO * 9), false)
  assert.equal(ligarSaida(true, m, 1000), true)
  assert.equal(parado(m, 1000 + LIMITE_PARADO - 1), false)
  assert.equal(parado(m, 1000 + LIMITE_PARADO), true)
  assert.equal(ligarSaida(false, m, 0), true)
  assert.equal(saiSozinho(m), false)
})
test('nome do aparelho', () => {
  assert.equal(nomeAparelho('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 Edg/140.0'), 'Edge no Windows')
  assert.equal(nomeAparelho('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'), 'Safari no iPhone')
  assert.equal(nomeAparelho('<script>alert(1)</script>'), 'Aparelho não identificado')
  assert.equal(nomeAparelho(null), 'Aparelho não identificado')
})
// Trava: o app nunca monta tela a partir de texto com código. Se alguém incluir um destes, o teste falha.
test('nenhuma tela aceita código vindo de texto', () => {
  const src = new URL('../', import.meta.url)
  const arquivos = readdirSync(src, { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => /\.jsx?$/.test(f) && !f.endsWith('.test.js'))
  assert.ok(arquivos.length > 50)
  for (const f of arquivos) assert.doesNotMatch(readFileSync(new URL(encodeURI(f), src), 'utf8'), /dangerouslySetInnerHTML|\.(inner|outer)HTML|insertAdjacentHTML|document\.write|\beval\(|new Function|srcDoc|javascript:/, f)
})
test('o site só roda os próprios scripts', () => {
  const csp = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8').match(/Content-Security-Policy: (.*)/)[1]
  const regra = nome => csp.split(';').map(p => p.trim()).find(p => p.startsWith(nome + ' ')) || ''
  assert.doesNotMatch(regra('script-src'), /unsafe|\*|data:|blob:/)
  assert.match(regra('form-action'), /'self'/)
  assert.match(regra('frame-ancestors'), /'none'/)
})
