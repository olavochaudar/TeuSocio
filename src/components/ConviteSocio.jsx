import { useEffect, useRef } from 'react'
import { acompanharRolagem } from './desenharConvite'
import './ConviteSocio.css'

export function ConviteSocio() {
  const palco = useRef(null)
  useEffect(() => acompanharRolagem(palco.current, '/convite/poses.webp'), [])

  return (
    <figure className="convite-socio">
      <div className="convite-arte">
        <img src="/convite/final.webp" width="1000" height="1320" alt="O mascote do Teu Sócio cumprimenta você com um aperto de mão." />
        <canvas ref={palco} aria-hidden="true" width="1000" height="1320" />
      </div>

    </figure>
  )
}
