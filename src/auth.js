const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const retorno = window.location.origin + '/auth/callback'

export const configurado = !!url && URL.canParse(url) && !!chave?.startsWith('sb_publishable_')

// A biblioteca do Supabase só é baixada quando o acesso está configurado.
export const acesso = configurado
  ? import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, chave, { auth: { flowType: 'pkce', detectSessionInUrl: false } }).auth)
  : Promise.resolve(null)
// Quem usa o acesso trata a falha. Isto só evita o aviso de promessa sem tratamento.
acesso.catch(() => {})

export function avisoAuth(erro) {
  if (!configurado) return 'Acesso indisponível. A configuração do Supabase ainda está pendente.'
  if (erro?.status === 429) return 'Muitas tentativas. Aguarde um pouco e tente novamente.'
  switch (erro?.code) {
    case 'email_not_confirmed': return 'Confirme seu e-mail antes de entrar.'
    case 'invalid_credentials': return 'Confira seu e-mail e sua senha.'
    case 'weak_password': return 'Escolha uma senha mais longa e difícil de adivinhar.'
    case 'user_already_exists':
    case 'email_exists': return 'Não foi possível cadastrar esse e-mail. Se já tem conta, tente entrar.'
    default: return 'Não foi possível concluir a solicitação. Tente novamente em instantes.'
  }
}

export async function cadastrar({ nome, email, celular, empresa, cnpj }, senha) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { data, error } = await auth.signUp({
    email,
    password: senha,
    options: {
      emailRedirectTo: retorno,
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
  const { error } = await auth.signInWithOAuth({ provider, options: { redirectTo: retorno } })
  if (error) throw error
}

export async function entrarComEmail(email, senha) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { error } = await auth.signInWithPassword({ email, password: senha })
  if (error) throw error
}

// Um código PKCE só pode ser usado uma vez, inclusive no StrictMode do React.
let troca
export function concluirRetorno() {
  if (troca) return troca
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  const cancelado = params.get('error') === 'access_denied' ||
    new URLSearchParams(window.location.hash.slice(1)).get('error') === 'access_denied'
  window.history.replaceState(null, '', '/')
  troca = (async () => {
    if (!configurado) return avisoAuth()
    if (cancelado) return 'A entrada foi cancelada. Você pode tentar novamente.'
    const falha = 'Não foi possível validar o link. Tente entrar novamente no navegador em que começou.'
    if (!code) return falha
    try {
      const auth = await acesso
      const { error } = await auth.exchangeCodeForSession(code)
      return error ? falha : ''
    } catch {
      return falha
    }
  })()
  return troca
}
