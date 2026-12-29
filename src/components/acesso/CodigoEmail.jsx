// Etapa extra do login depois de 5 erros: o código que chega no e-mail da conta.
import { useEffect, useState } from 'react'
import { PiArrowRightBold } from 'react-icons/pi'
import { avisoAuth, entrarComEmail } from '../../auth'
import { limparFalhas } from '../../acesso/protecao'
import { useRobo } from '../../acesso/useRobo'
import { Inicio } from './Inicio'
import '../../pages/DuasEtapas.css'

export function CodigoEmail({ email, senha, voltar }) {
  const robo = useRobo()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [falta, setFalta] = useState(60)
  useEffect(() => {
    if (!falta) return
    const t = setTimeout(() => setFalta(falta - 1), 1000)
    return () => clearTimeout(t)
  }, [falta])

  // Sem código, o mesmo pedido de login manda outro e-mail.
  async function tentar(codigo) {
    if (enviando) return
    setEnviando(true)
    setErro('')
    setAviso('')
    try {
      await robo.usar(t => entrarComEmail(email, senha, t, codigo))
      limparFalhas()
    } catch (falha) {
      if (falha?.code === 'codigo_email') {
        setFalta(60)
        setAviso('Se este e-mail tiver uma conta, enviamos outro código. São até 3 por hora.')
      } else setErro(avisoAuth(falha))
    } finally {
      setEnviando(false)
    }
  }
  function conferir(evento) {
    evento.preventDefault()
    tentar(evento.currentTarget.elements.codigo.value.trim())
  }

  return <Inicio>
    <form className="login-email" onSubmit={conferir} method="post" aria-labelledby="titulo-codigo-email">
      <h1 id="titulo-codigo-email">Confirme que é você</h1>
      <p>Houve muitas tentativas com a senha errada. Se <strong>{email}</strong> tiver uma conta, enviamos um código para esse e-mail.</p>
      <label htmlFor="codigo-email">Código do e-mail</label>
      <input id="codigo-email" name="codigo" className="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10}
        title="Só os números que chegaram no e-mail" required />
      {erro && <p role="alert" className="erro-acesso">{erro}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {robo.campo}
      <button className="botao-acesso principal" disabled={enviando} type="submit">{enviando ? 'Conferindo…' : 'Confirmar'} <PiArrowRightBold aria-hidden="true" /></button>
      <p>Não chegou? Veja o spam. Não foi você? Não passe o código para ninguém.</p>
      <div className="links-login">
        <button type="button" className="reenviar" disabled={enviando || falta > 0} onClick={() => tentar('')}>{falta ? `Enviar outro código em ${falta} s` : 'Enviar outro código'}</button>
      </div>
      <div className="links-login">
        <button type="button" className="reenviar" onClick={voltar}>Corrigir e-mail ou senha</button>
      </div>
    </form>
  </Inicio>
}
