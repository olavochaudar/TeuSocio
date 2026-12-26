import { lazy, Suspense, useEffect, useState } from 'react'
import { Login } from './pages/Login'
import { Inicio } from './components/acesso/Inicio'
import { acesso, avisoAuth, concluirRetorno, configurado } from './auth'

const pagina = window.location.pathname.toLowerCase().replace(/\/$/, '')
const retorno = pagina === '/auth/callback'

// Cada tela pesada fica em um arquivo próprio, baixado só quando é usada.
const baixarCadastro = () => import('./components/acesso/Cadastro')
const baixarConta = () => import('./components/acesso/CriaçãoConta')
const baixarPainel = () => import('./components/painel/Header')
const Cadastro = lazy(() => baixarCadastro().then(m => ({ default: m.Cadastro })))
const CriaçãoConta = lazy(() => baixarConta().then(m => ({ default: m.CriaçãoConta })))
const Header = lazy(() => baixarPainel().then(m => ({ default: m.Header })))

export default function App() {
  return <Suspense fallback={null}><Telas /></Suspense>
}

function Telas() {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(configurado || retorno)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let ativo = true
    let inscricao
    acesso.then(auth => {
      if (!ativo) return
      inscricao = auth?.onAuthStateChange((evento, sessao) => {
        if (!ativo) return
        setUsuario(sessao?.user ?? null)
        if (evento === 'INITIAL_SESSION' && !retorno) setCarregando(false)
      })
    }).catch(erro => {
      if (!ativo) return
      setAviso(avisoAuth(erro))
      setCarregando(false)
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
      const auth = await acesso
      const { error } = await auth.signOut({ scope: 'local' })
      if (error) throw error
      window.location.replace('/')
    } catch (erro) {
      setAviso(avisoAuth(erro))
    }
  }

  // Demonstração pública: dados fictícios, salvos só no aparelho. Não usa nem altera a sessão de quem tem conta.
  if (pagina === '/demonstracao' || import.meta.env.DEV && pagina === '/previa') {
    const visitante = { id: 'demonstracao', email: 'visitante@exemplo.com', user_metadata: { full_name: 'Visitante' } }
    return <Header usuario={visitante} sair={() => window.location.assign('/')} />
  }
  if (carregando) return <main className="tela-sessao" role="status">Verificando acesso…</main>
  if (usuario) return <Header key={usuario.id} usuario={usuario} sair={sair} aviso={aviso} />
  if (pagina === '/login') return <Login />
  if (pagina === '/login-pj') return <Login pj />
  if (pagina === '/cadastro') return <Cadastro />
  if (pagina === '/criar-conta-pj') return <CriaçãoConta pj />
  if (pagina === '/criar-conta') return <CriaçãoConta />
  return <Inicio aviso={aviso} />
}
