import { useEffect, useRef } from 'react'
import { acompanharRolagem } from './desenharConvite'
import { PiArrowRightBold } from 'react-icons/pi'
import './ConviteSocio.css'

export function ConviteSocio() {
  const palco = useRef(null)
  useEffect(() => acompanharRolagem(palco.current, '/convite/poses.webp'), [])

  return (
    <figure className="convite-socio">
      <div className="convite-arte">
        <img loading="lazy" src="/convite/final.webp" width="1000" height="1320" alt="O mascote do Teu Sócio cumprimenta você com um aperto de mão." />
        <canvas ref={palco} aria-hidden="true" width="1000" height="1320" />
      </div>
      <figcaption className="text-convite">
        <h2>
          Vamos ser{' '}
          <span>
            sócios?
            <svg aria-hidden="true" viewBox="0 0 240 20" fill="none">
              <path d="M4 16C59 4 163 -1 235 8C166 6 72 11 7 20Q1 20 4 16Z" fill="currentColor" />
            </svg>
          </span>
        </h2>
        <p>
          Com o <strong>Teu Sócio</strong>, você vê quanto gastou em casa,
          quanto lucrou no negócio e quanto pode guardar por mês.
        </p>
        <a className="button-convite-animado" href="/criar-conta">
          <span>Criar conta pessoal</span>
          <PiArrowRightBold aria-hidden="true" />
        </a>
        <a className="convite-empresa" href="/criar-conta-pj">Criar conta para minha empresa</a>
      </figcaption>
    </figure>
  )
}
