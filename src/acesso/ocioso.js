// Saída automática para computador dividido. É opcional e vale só no aparelho em que foi ligada.
const CHAVE = 'teusocio:sair-sozinho'
const USO = 'teusocio:ultimo-uso'
export const LIMITE_PARADO = 30 * 60000

export function saiSozinho(memoria = localStorage) {
  try { return memoria.getItem(CHAVE) === '1' } catch { return false }
}
export function marcarUso(memoria = localStorage, agora = Date.now()) {
  try { memoria.setItem(USO, String(agora)) } catch { /* sem armazenamento, não há o que contar */ }
}
export function ligarSaida(ligado, memoria = localStorage, agora = Date.now()) {
  marcarUso(memoria, agora)
  try { if (ligado) memoria.setItem(CHAVE, '1'); else memoria.removeItem(CHAVE) } catch { return false }
  return saiSozinho(memoria) === ligado
}
export function parado(memoria = localStorage, agora = Date.now()) {
  if (!saiSozinho(memoria)) return false
  const ultimo = Number(memoria.getItem(USO))
  return !(agora - ultimo < LIMITE_PARADO)
}

// O último uso é o mesmo para todas as abas. Ao reabrir o navegador depois do prazo, sai antes de contar o novo uso.
export function vigiar(sair) {
  let saindo = false
  const conferir = () => { if (!saindo && parado()) { saindo = true; sair() } }
  let anotado = 0
  const usar = () => {
    conferir()
    if (saindo || Date.now() - anotado < 15000) return
    anotado = Date.now()
    marcarUso()
  }
  usar()
  const eventos = ['pointerdown', 'keydown', 'scroll']
  eventos.forEach(e => window.addEventListener(e, usar, { passive: true, capture: true }))
  document.addEventListener('visibilitychange', conferir)
  const timer = setInterval(conferir, 15000)
  return () => {
    eventos.forEach(e => window.removeEventListener(e, usar, { capture: true }))
    document.removeEventListener('visibilitychange', conferir)
    clearInterval(timer)
  }
}
