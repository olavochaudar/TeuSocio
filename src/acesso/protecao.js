// Regras de senha e pausa depois de erros seguidos ao trocar a senha no perfil. No login, quem conta é o servidor.
// A pausa é só um freio neste navegador e dá para contornar. Quem limita de verdade é o servidor (Supabase Auth).

// Repetir a mesma regra em Authentication → Providers → Email, no Supabase: é lá que ela vale para todos.
export const MINIMO_SENHA = 10
export const REGRA_SENHA = 'Use pelo menos 10 caracteres, com letras e números.'

export function erroSenha(senha, { email = '', nome = '' } = {}) {
  if (!senha) return 'Crie uma senha.'
  if (senha.length < MINIMO_SENHA || !/[a-z]/i.test(senha) || !/\d/.test(senha)) return REGRA_SENHA
  // O Supabase recusa senhas acima de 72 bytes; letras com acento ocupam dois.
  if (new TextEncoder().encode(senha).length > 72) return 'Use uma senha mais curta, com até 72 caracteres.'
  const baixa = senha.toLowerCase()
  const pessoais = [email.split('@')[0], ...nome.split(/\s+/)].map(p => p.trim().toLowerCase()).filter(p => p.length > 3)
  if (pessoais.some(p => baixa.includes(p))) return 'Não use seu nome nem seu e-mail na senha.'
  if (new Set(baixa).size < 5 || /12345678|87654321|qwerty|password|senha/.test(baixa)) return 'Esta senha é fácil de adivinhar. Escolha outra.'
  return ''
}

const CHAVE = 'teusocio:tentativas'
const LIVRES = 5
const PAUSAS = [1, 5, 15] // minutos
const ESQUECER = 60 * 60000

function ler(memoria, agora) {
  try {
    const { falhas, ultima, ate } = JSON.parse(memoria.getItem(CHAVE))
    if ([falhas, ultima, ate].every(Number.isFinite) && ultima <= agora && agora - ultima < ESQUECER) return { falhas, ate }
  } catch { /* sem registro válido */ }
  return { falhas: 0, ate: 0 }
}

// Segundos que faltam para poder tentar de novo.
export function espera(memoria = localStorage, agora = Date.now()) {
  return Math.max(0, Math.ceil((ler(memoria, agora).ate - agora) / 1000))
}
export function registrarFalha(memoria = localStorage, agora = Date.now()) {
  const falhas = ler(memoria, agora).falhas + 1
  const pausa = falhas < LIVRES ? 0 : PAUSAS[Math.min(falhas - LIVRES, PAUSAS.length - 1)]
  try { memoria.setItem(CHAVE, JSON.stringify({ falhas, ultima: agora, ate: agora + pausa * 60000 })) } catch { /* o limite do servidor continua valendo */ }
}
export function limparFalhas(memoria = localStorage) {
  try { memoria.removeItem(CHAVE) } catch { /* nada a limpar */ }
}
export function avisoEspera(segundos) {
  const minutos = Math.ceil(segundos / 60)
  return `Muitas tentativas com a senha errada. Tente de novo em ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}.`
}
