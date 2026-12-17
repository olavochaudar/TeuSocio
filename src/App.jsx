import { Inicio } from './components/Inicio'

export default function App() {
  const rota = window.location.pathname

  if (rota === '/cadastro' || rota === '/cadastro/') {
    return (
      <main className="container-inicio">
        <div className="logo-inicio">
          <img src="/logoteusocio.png" alt="Teu Sócio" width="3256" height="920" />
        </div>
        <h1 className="titulo-cadastro">Cadastro em breve</h1>
        <div className="container-buttons-inicio">
          <p className="chamada-button">
            <a href="/">Voltar ao início</a>
          </p>
        </div>
      </main>
    )
  }

  return <Inicio />
}
