import { Cadastro } from './components/Cadastro'
import { CriaçãoConta } from './components/CriaçãoConta'
import { Inicio } from './components/Inicio'

export default function App() {

  const pagina = window.location.pathname

  if (pagina === '/cadastro' || pagina === '/cadastro/' || pagina === '/Cadastro/') {
    return <Cadastro />
  }

  const page = window.location.pathname

  if (page === '/criar-conta' || page === '/criar-conta/') {
    return <CriaçãoConta />
  }
  return (

    <div>
      <Inicio />

    </div>
  )
}
