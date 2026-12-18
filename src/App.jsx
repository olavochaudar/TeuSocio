import { Cadastro } from './components/Cadastro'
import { Inicio } from './components/Inicio'

export default function App() {

  const pagina = window.location.pathname

  if (pagina === '/cadastro' || pagina === '/Cadastro/') {
    return <Cadastro />
  }
  return (

    <div>
      <Inicio />
    </div>
  )
}
