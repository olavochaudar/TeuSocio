import { marcarUso } from './acesso/ocioso'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const retorno = window.location.origin + '/auth/callback'

export const configurado = !!url && URL.canParse(url) && !!chave?.startsWith('sb_publishable_')

// Login, cadastro, nova senha e reenvio passam pela nossa porta de entrada (supabase/functions/entrada),
// que responde igual exista ou não a conta e limita tentativas. O resto vai direto ao Supabase.
export function pelaPorta(endereco) {
  const u = new URL(endereco)
  const acao = u.pathname.match(/^\/auth\/v1\/(signup|recover|resend|token)$/)?.[1]
  if (!acao || (acao === 'token' && u.searchParams.get('grant_type') !== 'password')) return endereco
  u.pathname = '/functions/v1/entrada/' + acao
  return u.href
}

// A biblioteca do Supabase só é baixada quando o acesso está configurado.
// O código que chega por e-mail vai junto da senha, no mesmo pedido de login.
let codigoEmail = ''
function buscar(endereco, pedido) {
  if (typeof endereco !== 'string') return fetch(endereco, pedido)
  const destino = pelaPorta(endereco)
  if (!codigoEmail || !destino.includes('/entrada/token')) return fetch(destino, pedido)
  return fetch(destino, { ...pedido, body: JSON.stringify({ ...JSON.parse(pedido.body), codigo: codigoEmail }) })
}

const criar = opcoes => import('@supabase/supabase-js').then(({ createClient }) =>
  createClient(url, chave, {
    auth: { flowType: 'pkce', detectSessionInUrl: false, ...opcoes },
    global: { fetch: buscar },
  }))
export const cliente = configurado ? criar() : Promise.resolve(null)
export const acesso = cliente.then(c => c?.auth ?? null)
// Quem usa o acesso trata a falha. Isto só evita o aviso de promessa sem tratamento.
cliente.catch(() => {})
acesso.catch(() => {})

export function avisoAuth(erro) {
  if (!configurado) return 'Acesso indisponível. A configuração do Supabase ainda está pendente.'
  if (erro?.status === 429) return 'Muitas tentativas. Aguarde um pouco e tente novamente.'
  switch (erro?.code) {
    // Mesma frase para senha errada, conta que não existe e e-mail sem confirmar.
    case 'email_not_confirmed':
    case 'user_banned':
    case 'invalid_credentials': return 'E-mail ou senha inválidos'
    case 'mfa_verification_failed': return 'Código incorreto. Confira no aplicativo e digite de novo.'
    case 'codigo_invalido': return 'Código ou senha incorretos. Confira e digite de novo.'
    case 'conta_bloqueada': return 'Acesso bloqueado depois de 5 senhas erradas. Digite a senha certa para receber o código de desbloqueio no seu e-mail. Se não lembra, toque em Esqueci minha senha.'
    case 'codigo_email': return 'Sua conta está bloqueada depois de 5 senhas erradas. Saia e entre de novo para desbloquear com o código do seu e-mail.'
    case 'weak_password': return 'Esta senha é fraca. Escolha uma mais longa, com letras e números.'
    case 'provider_disabled': return 'Esta forma de entrar ainda não está disponível. Use seu e-mail e senha.'
    case 'same_password': return 'Escolha uma senha diferente da atual.'
    case 'captcha_failed': return 'Não foi possível confirmar que você não é um robô. Desative bloqueadores de anúncio nesta página e tente de novo.'
    default: return 'Não foi possível concluir a solicitação. Tente novamente em instantes.'
  }
}

export async function cadastrar({ nome, email, empresa }, senha, captchaToken) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { data, error } = await auth.signUp({
    email,
    password: senha,
    options: {
      emailRedirectTo: retorno,
      captchaToken,
      // Só o necessário para abrir a conta. CPF, CNPJ e telefone não são pedidos.
      data: {
        full_name: nome.trim(),
        tipo_conta: empresa ? 'pj' : 'pessoal',
        ...(empresa && { empresa: empresa.trim() }),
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

export async function entrarComEmail(email, senha, captchaToken, codigo = '') {
  const auth = await acesso
  if (!auth) throw new Error()
  marcarUso()
  codigoEmail = codigo
  try {
    const { error } = await auth.signInWithPassword({ email, password: senha, options: { captchaToken } })
    if (error) throw error
  } finally {
    codigoEmail = ''
  }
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
export async function trocarSenha(senha, atual) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { error } = await auth.updateUser({ password: senha, ...(atual && { current_password: atual }) })
  if (error) throw error
  const saida = await auth.signOut({ scope: 'others' })
  return !saida.error
}

// Quem pega o aparelho aberto não troca a senha sem saber a atual. A conferência é um login à parte,
// que passa pelo mesmo limite de tentativas e é encerrado em seguida, sem mexer na sessão em uso.
// `usar` recebe essa entrada recém-feita, para o que o banco só aceita de quem acabou de entrar.
export async function conferirSenha(email, senha, captchaToken, usar) {
  const novo = await criar({ persistSession: false, autoRefreshToken: false, storageKey: 'teusocio-conferir' })
  const { auth } = novo
  const { error } = await auth.signInWithPassword({ email, password: senha, options: { captchaToken } })
  if (error) throw error
  try { await usar?.(novo) } finally { await auth.signOut({ scope: 'local' }) }
}

// Aparelhos conectados. O banco só mostra e encerra as sessões da própria pessoa.
async function chamar(nome, dados) {
  const { data, error } = await (await cliente).rpc(nome, dados)
  if (error) throw error
  return data
}
export const listarAparelhos = () => chamar('minhas_sessoes')
export const encerrarAparelho = id => chamar('encerrar_sessao', { p_id: id })
// Acessos que a pessoa ainda não reconheceu e tentativas bloqueadas.
export const avisosDeAcesso = () => chamar('avisos_de_acesso')
// 'livre', 'ativar' (falta a verificação em duas etapas) ou 'bloqueada' (falta o código do e-mail).
// Quem barra os dados é o banco. Sem resposta, a tela segue e o banco continua decidindo.
export const estadoBloqueio = () => chamar('estado_bloqueio').catch(() => 'livre')
export const reconhecerAcessos = ate => chamar('reconhecer_acessos', { p_ate: ate })
export async function sairDosOutros() {
  const { error } = await (await acesso).signOut({ scope: 'others' })
  if (error) throw error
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
      marcarUso()
      const { data, error } = await auth.exchangeCodeForSession(code)
      return error ? { aviso: semSessao } : { aviso: '', recuperar: data.redirectType === 'recovery' }
    } catch {
      return { aviso: semSessao }
    }
  })()
  return troca
}

// Verificação em duas etapas (aplicativo autenticador). Quem exige o código de verdade é o banco.
const ativos = usuario => (usuario?.factors || []).filter(f => f.factor_type === 'totp' && f.status === 'verified')
export const temDuasEtapas = usuario => ativos(usuario).length > 0
export function faltaCodigo(sessao) {
  if (!ativos(sessao?.user).length) return false
  try {
    const meio = sessao.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(meio)).aal !== 'aal2'
  } catch {
    return true
  }
}

async function pedir(acao) {
  const auth = await acesso
  if (!auth) throw new Error()
  const { data, error } = await acao(auth)
  if (error) throw error
  return data
}
export const conferirCodigo = (fator, codigo) => pedir(auth => auth.mfa.challengeAndVerify({ factorId: fator, code: codigo }))
export const listarFatores = async () => (await pedir(auth => auth.mfa.listFactors())).all.filter(f => f.factor_type === 'totp')
export const desativarFator = fator => pedir(auth => auth.mfa.unenroll({ factorId: fator }))
export async function iniciarFator() {
  const lista = await listarFatores()
  // Sobras de uma ativação que não terminou.
  for (const f of lista) if (f.status !== 'verified') await desativarFator(f.id)
  const nome = 'Autenticador ' + (lista.filter(f => f.status === 'verified').length + 1) + ' · ' + new Date().toLocaleString('pt-BR')
  return pedir(auth => auth.mfa.enroll({ factorType: 'totp', friendlyName: nome, issuer: 'Teu Sócio' }))
}

// Sessão encerrada em outro lugar: o banco já nega tudo, então a tela volta para a entrada.
export async function sessaoEncerrada() {
  const auth = await acesso
  const { error } = await auth.getUser()
  // A biblioteca troca a recusa por "sessão ausente" e já limpa o aparelho.
  const ausente = error?.name === 'AuthSessionMissingError' || error?.code === 'session_not_found'
  if (!ausente && error?.status !== 401 && error?.status !== 403) return false
  await auth.signOut({ scope: 'local' })
  return true
}
