import { PiBriefcaseDuotone, PiUserDuotone } from 'react-icons/pi'
import { LoginSocial } from './LoginSocial'
import './Inicio.css'

export function Inicio({ aviso, children }) {
  return (
    <main className="inicio-principal">
      <div className="foto-inicio" aria-hidden="true">
        <img src="/img/empreendedorismo.webp" alt="" fetchPriority="high" />
      </div>
      <section className="acesso-inicio" aria-label="Acesso ao Teu Sócio">
        <a className="logo-inicio" href="/" aria-label="Teu Sócio – início">
          <img src="/img/logoteusocio.webp" alt="Teu Sócio" width="3256" height="920" />
        </a>
        {children ?? (
          <>
            <LoginSocial expandido />
            <p className="ou-email">ou use seu e-mail</p>
            {aviso && <p className="erro-acesso" role="alert">{aviso}</p>}
            <div className="acesso-tipo">
              <span><PiUserDuotone aria-hidden="true" /> Pessoal (PF)</span>
              <a href="/login" aria-label="Entrar na conta pessoal">Entrar</a>
              <a href="/criar-conta" aria-label="Criar conta pessoal">Criar conta</a>
            </div>
            <div className="acesso-tipo">
              <span><PiBriefcaseDuotone aria-hidden="true" /> Empresa (PJ)</span>
              <a href="/login-pj" aria-label="Entrar na conta PJ">Entrar</a>
              <a href="/criar-conta-pj" aria-label="Criar conta PJ">Criar conta</a>
            </div>
            <p className="chamada-button">Conheça o Teu Sócio. <a href="/cadastro">Comece agora</a></p>
            <p className="chamada-button chamada-demo">Quer ver por dentro? Demonstração <a href="/demonstracao">pessoal</a> ou <a href="/demonstracao-pj">da empresa</a></p>
          </>
        )}
      </section>
    </main>
  )
}
