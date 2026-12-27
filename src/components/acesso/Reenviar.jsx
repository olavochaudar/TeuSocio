import { useState } from 'react'
import { avisoAuth, reenviarConfirmacao } from '../../auth'
import { useRobo } from '../../acesso/useRobo'

export function Reenviar({ email }) {
  const [estado, setEstado] = useState('')
  const [aviso, setAviso] = useState('')
  const robo = useRobo()

  async function reenviar() {
    setEstado('enviando')
    setAviso('')
    try {
      await robo.usar(t => reenviarConfirmacao(email, t))
      setEstado('enviado')
      setAviso('Enviamos outro e-mail. Abra o link mais recente.')
    } catch (erro) {
      setEstado('')
      setAviso(erro?.status === 429 ? 'O limite de envios foi atingido. Procure o e-mail que já chegou ou tente de novo em uma hora.' : avisoAuth(erro))
    }
  }

  return (
    <>
      {robo.campo}
      <button type="button" className="reenviar" disabled={!!estado} onClick={reenviar}>
        {estado === 'enviando' ? 'Enviando…' : 'Reenviar e-mail de confirmação'}
      </button>
      {aviso && <p className="aviso-reenvio" role="status">{aviso}</p>}
    </>
  )
}
