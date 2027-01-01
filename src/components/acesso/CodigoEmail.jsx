// Desbloqueio da conta depois de 5 senhas erradas: o código que chega no e-mail da conta.
import { useEffect, useState } from 'react'
import { avisoAuth, entrarComEmail } from '../../auth'
import { mascararEmail, relogio } from '../../acesso/codigo'
import { limparFalhas } from '../../acesso/protecao'
import { useRobo } from '../../acesso/useRobo'
import { CampoCodigo } from './CampoCodigo'
import { TelaCodigo } from './TelaCodigo'

// O servidor manda no máximo um e-mail por minuto. Contar menos que isso prometeria um envio que não sai.
const ESPERA = 60

export function CodigoEmail({ email, senha, voltar }) {
  const robo = useRobo()
  const [reenviando, setReenviando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [falta, setFalta] = useState(ESPERA)
  useEffect(() => {
    if (!falta) return
    const t = setTimeout(() => setFalta(falta - 1), 1000)
    return () => clearTimeout(t)
  }, [falta])

  const entrar = codigo => robo.usar(t => entrarComEmail(email, senha, t, codigo))
  async function conferir(codigo) {
    setAviso('')
    await entrar(codigo)
    limparFalhas()
  }
  // Sem código, o mesmo pedido de login manda outro e-mail.
  async function reenviar() {
    setReenviando(true)
    setAviso('')
    try {
      await entrar('')
      limparFalhas()
    } catch (falha) {
      if (falha?.code === 'codigo_email') {
        setFalta(ESPERA)
        setAviso('Pedido feito. Veja também o spam. São até 3 códigos por hora.')
      } else setAviso(avisoAuth(falha))
    } finally {
      setReenviando(false)
    }
  }

  // "Se houver conta": a tela não revela se o e-mail tem cadastro.
  return <TelaCodigo titulo="Acesso bloqueado" linha={<>Foram 5 senhas erradas. Para desbloquear, digite o código. Se houver conta, enviamos para <strong>{mascararEmail(email)}</strong></>}>
    <CampoCodigo id="codigo-email" rotulo="Código de 6 números enviado por e-mail" conferir={conferir} travado={reenviando} foco>
      {ocupado => <div className="codigo-acoes">
        {robo.campo}
        {aviso && <p role="status">{aviso}</p>}
        <button type="button" className="codigo-link" disabled={ocupado || falta > 0} onClick={reenviar}>{falta ? `Reenviar em ${relogio(falta)}` : 'Reenviar código'}</button>
        <button type="button" className="codigo-link" disabled={ocupado} onClick={voltar}>Corrigir e-mail ou senha</button>
      </div>}
    </CampoCodigo>
  </TelaCodigo>
}
