import { useEffect, useState } from 'react'
import { Cadastro } from './components/Cadastro'
import { CriaçãoConta } from './components/CriaçãoConta'
import { Header } from './components/Header'
import { Login } from './pages/Login'
import { Inicio } from './components/Inicio'
import { auth, avisoAuth, concluirRetorno } from './auth'

const pagina = window.location.pathname.toLowerCase().replace(/\/$/, '')
const retorno = pagina === '/auth/callback'

export default function App() {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(!!auth || retorno)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let ativo = true
    const inscricao = auth?.onAuthStateChange((evento, sessao) => {
      if (!ativo) return
      setUsuario(sessao?.user ?? null)
      if (evento === 'INITIAL_SESSION' && !retorno) setCarregando(false)
    })
    if (retorno) {
      concluirRetorno().then(mensagem => {
        if (!ativo) return
        setAviso(mensagem)
        setCarregando(false)
      })
    }
    return () => {
      ativo = false
      inscricao?.data.subscription.unsubscribe()
    }
  }, [])

  async function sair() {
    try {
      const { error } = await auth.signOut({ scope: 'local' })
      if (error) throw error
      window.location.replace('/')
    } catch (erro) {
      setAviso(avisoAuth(erro))
    }
  }

  if (carregando) return <main className="tela-sessao" role="status">Verificando acesso…</main>
  if (usuario) return <Header usuario={usuario} sair={sair} aviso={aviso} />
  if (pagina === '/login') return <Login />
  if (pagina === '/login-pj') return <Login pj />
  if (pagina === '/cadastro') return <Cadastro />
  if (pagina === '/criar-conta-pj') return <CriaçãoConta pj />
  if (pagina === '/criar-conta') return <CriaçãoConta />
  return <Inicio aviso={aviso} />
}
