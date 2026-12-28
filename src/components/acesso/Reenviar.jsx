import { useState } from 'react'
import { avisoAuth, reenviarConfirmacao } from '../../auth'
import { useRobo } from '../../acesso/useRobo'

export function Reenviar({ email, dica }) {
  const [estado, setEstado] = useState('')
  const [aviso, setAviso] = useState('')
  const robo = useRobo()

  async function reenviar() {
    setEstado('enviando')
    setAviso('')
    try {
      await robo.usar(t => reenviarConfirmacao(email, t))
      setEstado('enviado')
      setAviso('Se este e-mail tiver uma conta para confirmar, o link chega em alguns minutos. Abra o mais recente.')
    } catch (erro) {
      setEstado('')
      setAviso(avisoAuth(erro))
    }
  }

  return (
    <>
      {dica && <p className="aviso-reenvio">{dica}</p>}
      {robo.campo}
      <button type="button" className="reenviar" disabled={!!estado} onClick={reenviar}>
        {estado === 'enviando' ? 'Enviando…' : 'Reenviar e-mail de confirmação'}
      </button>
      {aviso && <p className="aviso-reenvio" role="status">{aviso}</p>}
    </>
  )
}
