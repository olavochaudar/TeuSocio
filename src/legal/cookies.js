// Escolha sobre cookies de medição de uso. Hoje o app não usa nenhum: a resposta fica guardada para ser respeitada se um dia houver.
// Regra para o futuro: nada de medição roda sem `aceitou()` verdadeiro. Mudou a finalidade? Aumente VERSAO e a pergunta volta.
const CHAVE = 'teusocio:cookies'
export const VERSAO = 1
const opcoes = ['aceitou', 'recusou']
const ouvintes = new Set()
let naAba = '' // sem armazenamento, a escolha vale até recarregar

export function lerEscolha(memoria = globalThis.localStorage) {
  try {
    const { escolha, versao } = JSON.parse(memoria.getItem(CHAVE)) || {}
    if (versao === VERSAO && opcoes.includes(escolha)) return escolha
  } catch { /* sem registro válido */ }
  return naAba
}
export function escolher(escolha, memoria = globalThis.localStorage, agora = new Date()) {
  if (!opcoes.includes(escolha)) return
  try { memoria.setItem(CHAVE, JSON.stringify({ escolha, versao: VERSAO, em: agora.toISOString() })) } catch { naAba = escolha }
  ouvintes.forEach(avisar => avisar())
}
export const aceitou = memoria => lerEscolha(memoria) === 'aceitou'
export function acompanhar(avisar) {
  ouvintes.add(avisar)
  return () => ouvintes.delete(avisar)
}
