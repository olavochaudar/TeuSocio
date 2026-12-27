// Lembra, só nesta aba, em qual produto a pessoa estava antes de sair para o Google, Facebook ou Apple.
const CHAVE = 'teusocio:produto'
export const lembrar = id => { try { sessionStorage.setItem(CHAVE, id) } catch { /* só perde o atalho */ } }
export const lembrado = () => { try { return sessionStorage.getItem(CHAVE) } catch { return null } }
