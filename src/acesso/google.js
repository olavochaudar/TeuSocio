// Ida e volta da tela do Google, para ligar o Gmail da empresa. A volta só vale neste navegador e nesta sessão:
// o que prova isso fica guardado aqui e nunca vai no endereço.
const CHAVE = 'teusocio:google'
export const VOLTA = '/correio/google'
const base64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export async function prepararGoogle() {
  const verificador = base64url(crypto.getRandomValues(new Uint8Array(32)))
  const desafio = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador))))
  return { verificador, desafio }
}
export function guardarIda(url, verificador, memoria = sessionStorage) {
  const destino = new URL(url)
  if (destino.origin !== 'https://accounts.google.com') throw new Error('endereço inesperado')
  memoria.setItem(CHAVE, JSON.stringify({ estado: destino.searchParams.get('state'), verificador }))
  return destino.href
}

let volta = null
// Chamado ao abrir o app. Tira o código do endereço na hora.
export function capturarVolta(local = window.location, historico = window.history) {
  if (local.pathname.toLowerCase().replace(/\/$/, '') !== VOLTA) return false
  const p = new URLSearchParams(local.search)
  volta = { codigo: p.get('code'), estado: p.get('state') }
  historico.replaceState(null, '', '/pj#delegadas')
  return true
}
// Usada uma vez só. Devolve null sem volta, { erro } se algo não bate, ou o que o servidor precisa.
export function pegarVolta(memoria = sessionStorage) {
  if (!volta) return null
  const { codigo, estado } = volta
  volta = null
  let ida = null
  try { ida = JSON.parse(memoria.getItem(CHAVE)) } catch { /* sem ida guardada */ }
  memoria.removeItem(CHAVE)
  return codigo && estado && ida?.estado === estado ? { codigo, estado, verificador: ida.verificador } : { erro: 'google' }
}
