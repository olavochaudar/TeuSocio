// O botão do e-mail abre /tarefa#empresa.tarefa. Se a pessoa ainda precisa entrar ou criar a conta,
// o pedido espera aqui por um dia. São só números sem significado: quem libera a tarefa é o banco.
const CHAVE = 'teusocio:tarefa'
const DIA = 86400000
const FORMA = /^[0-9a-f-]{36}\.[\w%-]{1,360}$/i

export function lerPedido(hash) {
  const v = hash.replace(/^#/, '')
  if (!FORMA.test(v)) return null
  try {
    const i = v.indexOf('.')
    return { ambiente: v.slice(0, i).toLowerCase(), id: decodeURIComponent(v.slice(i + 1)) }
  } catch { return null }
}
export function guardarPedido(hash, memoria = localStorage, agora = Date.now()) {
  try { memoria.setItem(CHAVE, JSON.stringify({ hash: lerPedido(hash) ? hash : '', ate: agora + DIA })) } catch { /* sem memória, a pessoa abre o e-mail de novo */ }
}
export function esperandoTarefa(memoria = localStorage, agora = Date.now()) {
  try {
    const { hash, ate } = JSON.parse(memoria.getItem(CHAVE))
    return ate > agora && (hash === '' || lerPedido(hash)) ? '/tarefa' + hash : ''
  } catch { return '' }
}
export function esquecerPedido(memoria = localStorage) {
  try { memoria.removeItem(CHAVE) } catch { /* nada guardado */ }
}
