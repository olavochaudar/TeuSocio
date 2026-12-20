import { useEffect, useState } from 'react'
import {
  PiHouse, PiHouseFill, PiWallet, PiWalletFill, PiStorefront, PiStorefrontFill,
  PiUserCircle, PiUserCircleFill,
} from 'react-icons/pi'
import './Header.css'

const atalhos = [
  { id: 'inicio', nome: 'Início', icone: PiHouse, ativo: PiHouseFill },
  { id: 'pessoal', nome: 'Pessoal', icone: PiWallet, ativo: PiWalletFill, imagem: '/cards/financas.webp' },
  { id: 'negocio', nome: 'Negócio', icone: PiStorefront, ativo: PiStorefrontFill, imagem: '/cards/negocio.webp' },
  { id: 'perfil', nome: 'Perfil', icone: PiUserCircle, ativo: PiUserCircleFill, imagem: '/icones/cracha.webp' },
]

function indiceAtual() {
  return Math.max(0, atalhos.findIndex(item => '#' + item.id === window.location.hash))
}

function MenuInferior({ indice }) {
  function moverReflexo(evento) {
    const barra = evento.currentTarget
    const limite = barra.getBoundingClientRect()
    barra.style.setProperty('--reflexo-x', (evento.clientX - limite.left) + 'px')
    barra.style.setProperty('--reflexo-y', (evento.clientY - limite.top) + 'px')
  }

  return (
    <nav className="menu-inferior" aria-label="Menu principal"
      onPointerMove={moverReflexo}
      style={{ '--itens': atalhos.length, '--ativo': indice }}>
      <div className="menu-trilho">
        {atalhos.map((item, posicao) => {
          const selecionado = posicao === indice
          const Icone = selecionado ? item.ativo : item.icone
          return (
            <a key={item.id} href={'#' + item.id}
              aria-current={selecionado ? 'page' : undefined}>
              <Icone aria-hidden="true" />
              <span>{item.nome}</span>
            </a>
          )
        })}
      </div>
    </nav>
  )
}

export function Header({ usuario, sair, aviso }) {
  const [indice, setIndice] = useState(indiceAtual)
  const atual = atalhos[indice]

  useEffect(() => {
    const atualizar = () => setIndice(indiceAtual())
    window.addEventListener('hashchange', atualizar)
    return () => window.removeEventListener('hashchange', atualizar)
  }, [])

  return (
    <div className="container-header">
      <main className="previa-header" aria-live="polite">
        {atual.imagem ? (
          <div className="area-header" key={atual.id}>
            <img src={atual.imagem} alt="" width="152" height="152" />
            <h1>{atual.nome}</h1>
            {atual.id === 'perfil' && (
              <div className="perfil-interno">
                {usuario.user_metadata?.empresa && <p>{usuario.user_metadata.empresa}</p>}
                <p>{usuario.email}</p>
                {aviso && <p role="alert">{aviso}</p>}
                <button className="editar-conta" type="button" onClick={sair}>Sair da conta</button>
              </div>
            )}
          </div>
        ) : (
          <img className="logo-header" src="/logoteusocio.png" alt="Teu Sócio"
            width="3256" height="920" />
        )}
      </main>
      <MenuInferior indice={indice} />
    </div>
  )
}
