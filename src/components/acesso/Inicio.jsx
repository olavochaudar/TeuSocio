import { useState } from 'react'
import { PiArrowLeftBold, PiArrowRightBold, PiBriefcaseDuotone, PiUserDuotone } from 'react-icons/pi'
import { LoginSocial } from './LoginSocial'
import { LinksLegais } from '../../legal/Links'
import './Inicio.css'

const tipos = {
  pf: { nome: 'Pessoal', Icone: PiUserDuotone, frase: 'Para o dinheiro da sua casa e da sua rotina.', login: '/login', criar: '/criar-conta', demo: '/demonstracao' },
  pj: { nome: 'Empresa', Icone: PiBriefcaseDuotone, frase: 'Para o caixa e as contas do seu negócio.', login: '/login-pj', criar: '/criar-conta-pj', demo: '/demonstracao-pj' },
}

// Pessoal e Empresa são produtos separados. No início a escolha só troca os botões; no login, troca de página.
export function TipoConta({ atual, escolher }) {
  return (
    <div className="tipo-conta" data-tipo={atual} role="group" aria-label="Tipo de conta">
      {Object.entries(tipos).map(([id, { nome, Icone, login }]) => escolher
        ? <button key={id} type="button" aria-pressed={id === atual} onClick={() => escolher(id)}><Icone aria-hidden="true" /> {nome}</button>
        : <a key={id} href={login} aria-current={id === atual ? 'page' : undefined}><Icone aria-hidden="true" /> {nome}</a>)}
    </div>
  )
}

export function Inicio({ aviso, voltar, children }) {
  return (
    <main className="inicio-principal">
      <div className="foto-inicio" aria-hidden="true">
        <img src="/img/empreendedorismo.webp" alt="" fetchPriority="high" />
      </div>
      <section className="acesso-inicio" aria-label="Acesso ao Teu Sócio">
        {voltar && <a className="voltar-inicio" href={voltar} aria-label="Voltar"><PiArrowLeftBold aria-hidden="true" /> <span>Voltar</span></a>}
        <a className="marca-inicio" href="/" aria-label="Teu Sócio – início">
          <img className="marca-mascote" src="/img/abertura.webp" alt="" width="461" height="654" />
          <img className="marca-nome" src="/img/abertura-nome.webp" alt="" width="694" height="132" />
        </a>
        <div className="folha-inicio">{children ?? <Entrada aviso={aviso} />}<LinksLegais /></div>
      </section>
    </main>
  )
}

function Entrada({ aviso }) {
  const [escolha, setEscolha] = useState('')
  const tipo = tipos[escolha || 'pf']
  return (
    <>
      <header className="titulo-inicio">
        <h1>Que bom ter você aqui</h1>
        <p aria-live="polite">{tipo.frase}</p>
      </header>
      {aviso && <p className="erro-acesso" role="alert">{aviso}</p>}
      <TipoConta atual={escolha || 'pf'} escolher={setEscolha} />
      <div className="botoes-inicio">
        <a className="botao-acesso principal" href={tipo.login}>Entrar com e-mail <PiArrowRightBold aria-hidden="true" /></a>
        <a className="botao-acesso" href={tipo.criar}>Criar conta</a>
      </div>
      <p className="ou-email">ou continue com</p>
      <LoginSocial produto={escolha} />
      <p className="chamada-button"><a href={tipo.demo}>Ver demonstração</a><a href="/cadastro">Conhecer o Teu Sócio</a></p>
    </>
  )
}
