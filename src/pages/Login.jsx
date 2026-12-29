import { useState } from 'react'
import { PiArrowRightBold, PiEyeDuotone, PiEyeSlashDuotone } from 'react-icons/pi'
import { avisoAuth, entrarComEmail } from '../auth'
import { avisoEspera, espera, limparFalhas, registrarFalha } from '../acesso/protecao'
import { useRobo } from '../acesso/useRobo'
import { Reenviar } from '../components/acesso/Reenviar'
import { Inicio, TipoConta } from '../components/acesso/Inicio'
import './Login.css'

export function Login({ pj = false }) {
  const [visivel, setVisivel] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [recusado, setRecusado] = useState('')
  const robo = useRobo()

  async function entrar(evento) {
    evento.preventDefault()
    if (enviando) return
    const { email, senha } = evento.currentTarget.elements
    const falta = espera()
    if (falta) return setErro(avisoEspera(falta))
    setEnviando(true)
    setErro('')
    setRecusado('')
    try {
      await robo.usar(t => entrarComEmail(email.value.trim(), senha.value, t))
      limparFalhas()
    } catch (falha) {
      const invalido = ['invalid_credentials', 'email_not_confirmed'].includes(falha?.code)
      if (invalido) registrarFalha()
      const pausa = espera()
      setErro(pausa ? avisoEspera(pausa) : avisoAuth(falha))
      if (invalido) setRecusado(email.value.trim())
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Inicio>
      <form className="login-email" onSubmit={entrar} method="post" aria-labelledby="titulo-login">
        <h1 id="titulo-login">{pj ? 'Entrar na conta da empresa' : 'Entrar na conta pessoal'}</h1>
        <TipoConta atual={pj ? 'pj' : 'pf'} />
        <label htmlFor="login-email">{pj ? 'E-mail da conta da empresa' : 'E-mail'}</label>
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
        <a className="esqueci-senha" href={pj ? '/esqueci-senha-pj' : '/esqueci-senha'}>Esqueci minha senha</a>
        {erro && <p role="alert" className="erro-acesso">{erro}</p>}
        {recusado && <Reenviar key={recusado} email={recusado} dica="Criou a conta agora? Confirme pelo link enviado ao seu e-mail." />}
        {robo.campo}
        <button className="botao-acesso principal" disabled={enviando} type="submit">
          {enviando ? 'Entrando…' : 'Entrar'} <PiArrowRightBold aria-hidden="true" />
        </button>
        <a className="botao-acesso" href={pj ? '/demonstracao-pj' : '/demonstracao'}>Ver demonstração</a>
        <div className="links-login">
          <a href="/">Voltar</a>
          <a href={pj ? '/criar-conta-pj' : '/criar-conta'}>{pj ? 'Criar conta da empresa' : 'Criar conta pessoal'}</a>
        </div>
      </form>
    </Inicio>
  )
}
