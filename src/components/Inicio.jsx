import { useRef, useState } from 'react'
import { entrarComEmail, avisoAuth } from '../auth'
import { LoginSocial } from './LoginSocial'
import './Inicio.css'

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

export function Inicio({ aviso }) {
  const janela = useRef(null)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(event) {
    event.preventDefault()
    if (enviando) return
    const { email, senha } = event.currentTarget.elements
    setEnviando(true)
    setErro('')
    try {
      await entrarComEmail(email.value.trim(), senha.value)
    } catch (falha) {
      setErro(avisoAuth(falha))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="container-inicio inicio-principal">
      <h1 className="logo-inicio">
        <img src="/logoteusocio.png" alt="Teu Sócio" width="3256" height="920" />
      </h1>

      <Mascote />

      <div className="container-buttons-inicio">
        <LoginSocial />
        <button className="button-inicio" type="button" onClick={() => janela.current.showModal()}>
          <img className="icone-email-inicio" src="/icones/envelope.webp" alt="" width="26" height="26" />
          Entrar com E-mail
        </button>

        {aviso && <p className="erro-acesso" role="alert">{aviso}</p>}
        <p className="chamada-button">
          Vamos ser sócios?{' '}
          <a href='/cadastro'>Comece agora</a>
        </p>
      </div>
      <dialog ref={janela} className="janela-login" aria-labelledby="titulo-login"
        onClose={() => {
          janela.current?.querySelector('form').reset()
          setErro('')
        }}>
        <form method="post" onSubmit={entrar}>
          <h2 id="titulo-login">Entrar com e-mail</h2>
          <label>E-mail
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>Senha
            <input name="senha" type="password" autoComplete="current-password" required />
          </label>
          {erro && <p className="erro-acesso" role="alert">{erro}</p>}
          <button className="acao-conta" type="submit" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
          <button className="editar-conta" type="button" onClick={() => janela.current.close()}>Voltar</button>
        </form>
      </dialog>
    </main>
  )
}
