import { useState } from 'react'
import { FcGoogle } from 'react-icons/fc'
import './Inicio.css'

function IconeEmail() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="4" width="22" height="16" rx="3.5" fill="#2463D8" />
      <path d="M2 18.9 12 11l10 7.9a3.5 3.5 0 0 1-2.5 1.1h-15A3.5 3.5 0 0 1 2 18.9Z" fill="#398BFA" />
      <path d="M1.5 5.7A3.5 3.5 0 0 1 4.5 4h15a3.5 3.5 0 0 1 3 1.7L12 13.4Z" fill="#58B4FF" />
      <path d="m2.5 6.6 8.3 6.1a2 2 0 0 0 2.4 0l8.3-6.1" fill="none" stroke="white" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

const gif = '/imginicio-animado.gif'
const webp = '/imginicio-animado.webp'
const imagemEstatica = '/imginicio.png'

function Mascote() {
  const [alternativa, setAlternativa] = useState(null)

  function tentarOutroFormato({ currentTarget }) {
    const origem = currentTarget.currentSrc || currentTarget.src
    if (origem.endsWith(imagemEstatica)) return
    if (alternativa) {
      setAlternativa(imagemEstatica)
      return
    }
    setAlternativa(origem.endsWith(gif) ? webp : gif)
  }

  return (
    <picture className="container-img-inicio">
      <source media="(prefers-reduced-motion: reduce)" srcSet={imagemEstatica} />
      {!alternativa && (
        <source
          media="(min-width: 768px) and (pointer: fine)"
          type="image/webp"
          srcSet={webp}
        />
      )}
      <img
        className="img-teu-socio"
        src={alternativa || gif}
        onError={tentarOutroFormato}
        alt=""
        width="500"
        height="500"
        draggable={false}
      />
    </picture>
  )
}

export function Inicio({ login }) {
  return (
    <main className="container-inicio inicio-principal">
      <h1 className="logo-inicio">
        <img src="/logoteusocio.png" alt="Teu Sócio" width="3256" height="920" />
      </h1>

      <Mascote />

      <div className="container-buttons-inicio">
        <button className="button-inicio" type="button" onClick={login}>
          <FcGoogle aria-hidden="true" />
          Entrar com Google
        </button>
        <button className="button-inicio" type="button" onClick={login}>
          <IconeEmail />
          Entrar com E-mail
        </button>

        <p className="chamada-button">
          Vamos ser sócios?{' '}
          <a href="/cadastro">Comece agora</a>
        </p>
      </div>
    </main>
  )
}
