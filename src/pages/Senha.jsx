import { useState } from 'react'
import { PiArrowRightBold, PiEyeDuotone, PiEyeSlashDuotone } from 'react-icons/pi'
import { avisoAuth, pedirNovaSenha, trocarSenha } from '../auth'
import { erroSenha, limparFalhas, REGRA_SENHA } from '../acesso/protecao'
import { useRobo } from '../acesso/useRobo'
import { Inicio } from '../components/acesso/Inicio'
import './Login.css'

export function EsqueciSenha({ pj = false }) {
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState('')
  const [erro, setErro] = useState('')
  const robo = useRobo()
  const login = pj ? '/login-pj' : '/login'

  async function pedir(evento) {
    evento.preventDefault()
    if (enviando) return
    const email = evento.currentTarget.elements.email.value.trim()
    setEnviando(true)
    setErro('')
    try {
      await robo.usar(t => pedirNovaSenha(email, t))
      setEnviado(email)
    } catch (falha) {
      setErro(avisoAuth(falha))
    } finally {
      setEnviando(false)
    }
  }

  // A resposta é a mesma com ou sem conta, para ninguém descobrir quem é cliente.
  if (enviado) return <Inicio>
    <div className="login-email" role="status">
      <h1>Confira seu e-mail</h1>
      <p>Se <strong>{enviado}</strong> tiver uma conta, você vai receber um link para criar outra senha.</p>
      <p>Abra o link neste mesmo navegador. Não chegou? Veja o spam.</p>
      <a className="botao-acesso" href={login}>Voltar para entrar</a>
    </div>
  </Inicio>

  return <Inicio>
    <form className="login-email" onSubmit={pedir} method="post" aria-labelledby="titulo-esqueci">
      <h1 id="titulo-esqueci">Esqueci minha senha</h1>
      <p>Informe o e-mail da sua conta. Vamos enviar um link para você criar outra senha.</p>
      <label htmlFor="esqueci-email">E-mail</label>
      <input id="esqueci-email" type="email" name="email" autoComplete="username" placeholder="voce@exemplo.com" required />
      {erro && <p role="alert" className="erro-acesso">{erro}</p>}
      {robo.campo}
      <button className="botao-acesso principal" disabled={enviando} type="submit">
        {enviando ? 'Enviando…' : 'Enviar link'} <PiArrowRightBold aria-hidden="true" />
      </button>
      <div className="links-login"><a href={login}>Voltar</a></div>
    </form>
  </Inicio>
}

export function NovaSenha({ usuario, pronto, sair }) {
  const [visivel, setVisivel] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [trocada, setTrocada] = useState(false)
  const [aviso, setAviso] = useState('')

  async function salvar(evento) {
    evento.preventDefault()
    if (enviando) return
    const { senha, repetir } = evento.currentTarget.elements
    const problema = erroSenha(senha.value, { email: usuario.email, nome: usuario.user_metadata?.full_name }) ||
      (senha.value !== repetir.value && 'As senhas não coincidem.')
    if (problema) return setErro(problema)
    setEnviando(true)
    setErro('')
    try {
      const saiu = await trocarSenha(senha.value)
      limparFalhas()
      setAviso(saiu ? 'Os outros aparelhos conectados à sua conta vão precisar entrar de novo.'
        : 'Não foi possível desconectar os outros aparelhos agora.')
      setTrocada(true)
    } catch (falha) {
      setErro(avisoAuth(falha))
    } finally {
      setEnviando(false)
    }
  }

  if (trocada) return <Inicio>
    <div className="login-email" role="status">
      <h1>Senha trocada</h1>
      <p>{aviso}</p>
      <button type="button" className="botao-acesso principal" onClick={pronto}>Abrir minha conta <PiArrowRightBold aria-hidden="true" /></button>
    </div>
  </Inicio>

  return <Inicio>
    <form className="login-email" onSubmit={salvar} method="post" aria-labelledby="titulo-nova">
      <h1 id="titulo-nova">Crie uma nova senha</h1>
      <p id="regra-senha">{REGRA_SENHA}</p>
      <input type="hidden" name="email" autoComplete="username" value={usuario.email} readOnly />
      <label htmlFor="nova-senha">Nova senha</label>
      <div className="senha-login">
        <input id="nova-senha" type={visivel ? 'text' : 'password'} name="senha" autoComplete="new-password" aria-describedby="regra-senha" required />
        <button type="button" onClick={() => setVisivel(!visivel)} aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}>
          {visivel ? <PiEyeSlashDuotone /> : <PiEyeDuotone />}
        </button>
      </div>
      <label htmlFor="repetir-senha">Repita a nova senha</label>
      <input id="repetir-senha" type={visivel ? 'text' : 'password'} name="repetir" autoComplete="new-password" required />
      {erro && <p role="alert" className="erro-acesso">{erro}</p>}
      <button className="botao-acesso principal" disabled={enviando} type="submit">
        {enviando ? 'Salvando…' : 'Salvar nova senha'} <PiArrowRightBold aria-hidden="true" />
      </button>
      <div className="links-login"><button type="button" className="reenviar" onClick={sair}>Cancelar e sair</button></div>
    </form>
  </Inicio>
}
