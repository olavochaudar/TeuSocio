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

export function Inicio({ login }) {
  return (
    <main className="container-inicio inicio-principal">
      <h1 className="logo-inicio">
        <img src="/logoteusocio.png" alt="Teu Sócio" width="3256" height="920" />
      </h1>

      <picture className="container-img-inicio">
        <source media="(prefers-reduced-motion: reduce)" srcSet="/imginicio.png" />
        <source type="image/webp" srcSet="/imginicio-animado.webp" />
        <img
          className="img-teu-socio"
          src="/imginicio-animado.gif"
          alt=""
          width="500"
          height="500"
          draggable={false}
        />
      </picture>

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
