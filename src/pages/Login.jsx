import { useState } from 'react'
import { PiArrowRightBold, PiEyeDuotone, PiEyeSlashDuotone } from 'react-icons/pi'
import { avisoAuth, entrarComEmail } from '../auth'
import { limparFalhas } from '../acesso/protecao'
import { CodigoEmail } from '../components/acesso/CodigoEmail'
import { useRobo } from '../acesso/useRobo'
import { Reenviar } from '../components/acesso/Reenviar'
import { Inicio, TipoConta } from '../components/acesso/Inicio'
import './Login.css'

export function Login({ pj = false, tarefa = false }) {
  const [visivel, setVisivel] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [recusado, setRecusado] = useState('')
  // Com a conta bloqueada (5 senhas erradas), o servidor pede o código que chega por e-mail. Aqui ficam o e-mail e a senha digitados.
  const [pedido, setPedido] = useState(null)
  const robo = useRobo()

  async function entrar(evento) {
    evento.preventDefault()
    if (enviando) return
    const { email, senha } = evento.currentTarget.elements
    setEnviando(true)
    setErro('')
    setRecusado('')
    try {
      await robo.usar(t => entrarComEmail(email.value.trim(), senha.value, t))
      limparFalhas()
    } catch (falha) {
      if (falha?.code === 'codigo_email') return setPedido({ email: email.value.trim(), senha: senha.value })
      setErro(avisoAuth(falha))
      if (['invalid_credentials', 'email_not_confirmed'].includes(falha?.code)) setRecusado(email.value.trim())
    } finally {
      setEnviando(false)
    }
  }

  if (pedido) return <CodigoEmail {...pedido} voltar={() => setPedido(null)} />

  return (
    <Inicio voltar="/">
      <form className="login-email" onSubmit={entrar} method="post" aria-labelledby="titulo-login">
        <h1 id="titulo-login">{tarefa ? 'Entre para ver sua tarefa' : pj ? 'Entrar na conta da empresa' : 'Entrar na conta pessoal'}</h1>
        {tarefa ? <p>Use o mesmo e-mail em que a tarefa chegou. Se ainda não tem conta, crie uma. É grátis para ver suas tarefas.</p> : <TipoConta atual={pj ? 'pj' : 'pf'} />}
        <label htmlFor="login-email">E-mail</label>
        <input id="login-email" type="email" name="email" autoComplete="username"
          placeholder={pj ? 'voce@empresa.com.br' : 'voce@exemplo.com'} required />
        <div className="campo-senha">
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
        </div>
        {erro && <p role="alert" className="erro-acesso">{erro}</p>}
        {recusado && <Reenviar key={recusado} email={recusado} dica="Criou a conta agora? Confirme pelo link enviado ao seu e-mail." />}
        {robo.campo}
        <button className="botao-acesso principal" disabled={enviando} type="submit">
          {enviando ? 'Entrando…' : 'Entrar'} <PiArrowRightBold aria-hidden="true" />
        </button>
        <p className="nova-conta">Ainda não tem conta? <a href={pj ? '/criar-conta-pj' : '/criar-conta'}>Criar conta</a></p>
        <div className="links-login"><a href={pj ? '/demonstracao-pj' : '/demonstracao'}>Ver demonstração</a></div>
      </form>
    </Inicio>
  )
}
