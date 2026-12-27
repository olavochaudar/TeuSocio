import { useState } from 'react'
import { FaApple, FaFacebook } from 'react-icons/fa'
import { FcGoogle } from 'react-icons/fc'
import { avisoAuth, entrarComProvedor } from '../../auth'
import { lembrar } from '../../acesso/lembrete'
import './LoginSocial.css'

const provedores = [
  { id: 'google', nome: 'Google', Icone: FcGoogle },
  { id: 'facebook', nome: 'Facebook', Icone: FaFacebook },
  { id: 'apple', nome: 'Apple', Icone: FaApple },
]

export function LoginSocial({ expandido = false, produto }) {
  const [pendente, setPendente] = useState('')
  const [erro, setErro] = useState('')

  async function entrar(id) {
    if (pendente) return
    setErro('')
    setPendente(id)
    // Depois de entrar pela rede social, abre o produto em que a pessoa estava.
    if (produto) lembrar(produto)
    try {
      await entrarComProvedor(id)
    } catch (falha) {
      setErro(avisoAuth(falha))
    } finally {
      setPendente('')
    }
  }

  return (
    <div className="login-social" role="group" aria-label="Entrar com outra conta">
      {provedores.map(({ id, nome, Icone }) => (
        <button key={id} type="button" aria-label={'Entrar com ' + nome}
          title={'Entrar com ' + nome} disabled={!!pendente} onClick={() => entrar(id)}>
          <Icone aria-hidden="true" />
          <span>{pendente === id ? 'Abrindo…' : expandido ? 'Continuar com ' + nome : nome}</span>
        </button>
      ))}
      {erro && <p className="erro-acesso" role="alert">{erro}</p>}
    </div>
  )
}
