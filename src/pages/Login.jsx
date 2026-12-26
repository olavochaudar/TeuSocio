import { useState } from 'react'
import { PiArrowRightBold, PiEyeDuotone, PiEyeSlashDuotone } from 'react-icons/pi'
import { avisoAuth, entrarComEmail } from '../auth'
import { Inicio } from '../components/acesso/Inicio'
import './Login.css'

export function Login({ pj = false }) {
  const [visivel, setVisivel] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function entrar(evento) {
    evento.preventDefault()
    if (enviando) return
    const { email, senha } = evento.currentTarget.elements
    setEnviando(true)
    setErro('')
    try {
      await entrarComEmail(email.value.trim(), senha.value)
    } catch (falha) {
      setErro(avisoAuth(falha))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Inicio>
      <form className="login-email" onSubmit={entrar} method="post" aria-labelledby="titulo-login">
        <h1 id="titulo-login">{pj ? 'Entrar na conta PJ' : 'Entrar na conta pessoal'}</h1>
        <label htmlFor="login-email">{pj ? 'E-mail da conta PJ' : 'E-mail'}</label>
        <input id="login-email" type="email" name="email" autoComplete="username"
          placeholder={pj ? 'voce@empresa.com.br' : 'voce@exemplo.com'} required />
        <label htmlFor="login-senha">Senha</label>
        <div className="senha-login">
          <input id="login-senha" type={visivel ? 'text' : 'password'} name="senha"
            placeholder="Sua senha" autoComplete="current-password" required />
          <button type="button" onClick={() => setVisivel(!visivel)}
            aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'}>
            {visivel ? <PiEyeSlashDuotone /> : <PiEyeDuotone />}
          </button>
        </div>
        {erro && <p role="alert" className="erro-acesso">{erro}</p>}
        <button className="botao-acesso" disabled={enviando} type="submit">
          {enviando ? 'Entrando…' : pj ? 'Entrar na conta PJ' : 'Entrar'} <PiArrowRightBold aria-hidden="true" />
        </button>
        {import.meta.env.DEV && <a className="botao-acesso" href="/previa">Entrar sem login (só neste computador)</a>}
        <div className="links-login">
          <a href="/">Voltar</a>
          <a href={pj ? '/criar-conta-pj' : '/cadastro'}>{pj ? 'Criar conta PJ' : 'Criar conta pessoal'}</a>
        </div>
      </form>
    </Inicio>
  )
}
