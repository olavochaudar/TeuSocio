const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const retorno = window.location.origin + '/auth/callback'

export const configurado = !!url && URL.canParse(url) && !!chave?.startsWith('sb_publishable_')

// A biblioteca do Supabase só é baixada quando o acesso está configurado.
export const cliente = configurado
  ? import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, chave, { auth: { flowType: 'pkce', detectSessionInUrl: false } }))
  : Promise.resolve(null)
export const acesso = cliente.then(c => c?.auth ?? null)
// Quem usa o acesso trata a falha. Isto só evita o aviso de promessa sem tratamento.
cliente.catch(() => {})
acesso.catch(() => {})

export function avisoAuth(erro) {
  if (!configurado) return 'Acesso indisponível. A configuração do Supabase ainda está pendente.'
  if (erro?.status === 429) return 'Muitas tentativas. Aguarde um pouco e tente novamente.'
  switch (erro?.code) {
    case 'email_not_confirmed': return 'Falta confirmar seu e-mail. Abra o link que enviamos e depois entre. Veja também o spam.'
    case 'invalid_credentials': return 'Confira seu e-mail e sua senha.'
    case 'weak_password': return 'Esta senha é fraca. Escolha uma mais longa, com letras e números.'
    case 'provider_disabled': return 'Esta forma de entrar ainda não está disponível. Use seu e-mail e senha.'
    case 'same_password': return 'Escolha uma senha diferente da atual.'
    case 'captcha_failed': return 'Não foi possível confirmar que você não é um robô. Desative bloqueadores de anúncio nesta página e tente de novo.'
    case 'email_address_not_authorized': return 'Ainda não conseguimos enviar e-mails para este endereço.'
    case 'user_already_exists':
    case 'email_exists': return 'Não foi possível cadastrar esse e-mail. Se já tem conta, tente entrar.'
    default: return 'Não foi possível concluir a solicitação. Tente novamente em instantes.'
  }
}

export async function cadastrar({ nome, email, celular, empresa, cnpj }, senha, captchaToken) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { data, error } = await auth.signUp({
    email,
    password: senha,
    options: {
      emailRedirectTo: retorno,
      captchaToken,
      data: {
        full_name: nome.trim(),
        celular: celular.trim(),
        tipo_conta: empresa ? 'pj' : 'pessoal',
        ...(empresa && {
          empresa: empresa.trim(),
          cnpj: cnpj.replace(/[./\s-]/g, '').toUpperCase(),
        }),
      },
    },
  })
  if (error) throw error
  return data
}

export async function entrarComProvedor(provider) {
  const auth = await acesso
  if (!auth) throw new Error()
  // Sem esta conferência, um provedor desligado levaria a pessoa a uma página de erro do Supabase.
  const { external } = await (await fetch(url.replace(/\/$/, '') + '/auth/v1/settings', { headers: { apikey: chave } })).json()
  if (!external?.[provider]) throw Object.assign(new Error(), { code: 'provider_disabled' })
  const { error } = await auth.signInWithOAuth({ provider, options: { redirectTo: retorno } })
  if (error) throw error
}

export async function entrarComEmail(email, senha, captchaToken) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { error } = await auth.signInWithPassword({ email, password: senha, options: { captchaToken } })
  if (error) throw error
}

export async function reenviarConfirmacao(email, captchaToken) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { error } = await auth.resend({ type: 'signup', email, options: { emailRedirectTo: retorno, captchaToken } })
  if (error) throw error
}

export async function pedirNovaSenha(email, captchaToken) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { error } = await auth.resetPasswordForEmail(email, { redirectTo: retorno, captchaToken })
  if (error) throw error
}

// Depois da troca, encerra as sessões dos outros aparelhos. Devolve se conseguiu encerrar.
export async function trocarSenha(senha) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { error } = await auth.updateUser({ password: senha })
  if (error) throw error
  const saida = await auth.signOut({ scope: 'others' })
  return !saida.error
}

// Um código PKCE só pode ser usado uma vez, inclusive no StrictMode do React.
// Devolve o aviso para a tela e se o link era de troca de senha.
let troca
export function concluirRetorno() {
  if (troca) return troca
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  const hash = window.location.hash.slice(1)
  const cancelado = params.get('error') === 'access_denied' ||
    new URLSearchParams(hash).get('error') === 'access_denied'
  window.history.replaceState(null, '', '/')
  troca = (async () => {
    if (!configurado) return { aviso: avisoAuth() }
    if (new URLSearchParams(hash).get('error_code') === 'otp_expired') return { aviso: 'Este link venceu ou já foi usado. Tente entrar com seu e-mail e sua senha. Se precisar, peça outro link na tela de entrada.' }
    if (cancelado) return { aviso: 'A entrada foi cancelada. Você pode tentar novamente.' }
    const falha = 'Não foi possível validar o link. Ele pode ter vencido ou já ter sido usado. Tente entrar com seu e-mail e sua senha.'
    // O código só chega depois que o Supabase aceita o link. Se a troca falha, o e-mail já está confirmado.
    const semSessao = 'Não foi possível entrar por este link. Se você acabou de confirmar o e-mail, já pode entrar com sua senha. Se estava trocando a senha, peça outro link e abra no mesmo navegador.'
    if (!code) return { aviso: falha }
    try {
      const auth = await acesso
      const { data, error } = await auth.exchangeCodeForSession(code)
      return error ? { aviso: semSessao } : { aviso: '', recuperar: data.redirectType === 'recovery' }
    } catch {
      return { aviso: semSessao }
    }
  })()
  return troca
}
