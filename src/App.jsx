import { lazy, Suspense, useEffect, useState } from 'react'
import { Login } from './pages/Login'
import { Inicio } from './components/acesso/Inicio'
import { Abertura } from './components/acesso/Abertura'
import { EsqueletoEntrada, EsqueletoPainel } from './components/Esqueleto'
import { acesso, avisoAuth, concluirRetorno, configurado, faltaCodigo } from './auth'
import { vigiar } from './acesso/ocioso'
import { passar } from './acesso/codigo'
import { comTarefas } from './acesso/recursos'
import { capturarVolta } from './acesso/google'
import { paginas } from './legal/paginas'
import { AvisoCookies } from './legal/AvisoCookies'
import { esperandoTarefa, guardarPedido } from './acesso/tarefaPedida'

// Volta da tela do Google, ao ligar o Gmail da empresa: vira /pj antes de tudo.
if (comTarefas) capturarVolta()
const pagina = window.location.pathname.toLowerCase().replace(/\/$/, '')
const retorno = pagina === '/auth/callback'
// Botão do e-mail de tarefa. Quem ainda vai entrar ou criar conta volta para ela depois.
const querTarefa = comTarefas && pagina === '/tarefa'
if (querTarefa) guardarPedido(window.location.hash)

// Cada tela pesada fica em um arquivo próprio, baixado só quando é usada.
const baixarCadastro = () => import('./components/acesso/Cadastro')
const baixarConta = () => import('./components/acesso/CriaçãoConta')
const Cadastro = lazy(() => baixarCadastro().then(m => ({ default: m.Cadastro })))
const CriaçãoConta = lazy(() => baixarConta().then(m => ({ default: m.CriaçãoConta })))
const EsqueciSenha = lazy(() => import('./pages/Senha').then(m => ({ default: m.EsqueciSenha })))
const NovaSenha = lazy(() => import('./pages/Senha').then(m => ({ default: m.NovaSenha })))
const Desafio = lazy(() => import('./pages/DuasEtapas').then(m => ({ default: m.Desafio })))
const Portal = lazy(() => import('./acesso/Portal').then(m => ({ default: m.Portal })))
const MinhasTarefas = lazy(() => import('./acesso/MinhasTarefas').then(m => ({ default: m.MinhasTarefas })))
const Demonstracao = lazy(() => import('./acesso/Demonstracao').then(m => ({ default: m.Demonstracao })))
const PaginaLegal = __PAGINAS_LEGAIS__ ? lazy(() => import('./legal/PaginaLegal').then(m => ({ default: m.PaginaLegal }))) : null
// Cada produto tem a própria demonstração. A prévia é o mesmo painel, com funções ainda em teste.
const demonstracoes = { '/demonstracao': 'pf', '/demonstracao-pj': 'pj', ...(import.meta.env.DEV && { '/previa': 'pf', '/previa-pj': 'pj' }) }

// Enquanto carrega, aparece o desenho da tela que está para abrir.
const doPainel = ['/pf', '/pj'].includes(pagina) || Object.hasOwn(demonstracoes, pagina)
const Esqueleto = doPainel ? EsqueletoPainel : EsqueletoEntrada

export default function App() {
  return <><Abertura /><Suspense fallback={<Esqueleto />}><Telas /></Suspense>{PaginaLegal && <AvisoCookies />}</>
}

function Telas() {
  const [usuario, setUsuario] = useState(null)
  const [carregando, setCarregando] = useState(configurado || retorno)
  const [aviso, setAviso] = useState('')
  const [recuperar, setRecuperar] = useState(false)
  const [codigo, setCodigo] = useState(false)

  useEffect(() => {
    let ativo = true
    let inscricao
    acesso.then(auth => {
      if (!ativo) return
      inscricao = auth?.onAuthStateChange((evento, sessao) => {
        // Na tela de código, espera o check aparecer antes de seguir.
        passar(() => {
          if (!ativo) return
          setUsuario(sessao?.user ?? null)
          setCodigo(faltaCodigo(sessao))
          if (evento === 'INITIAL_SESSION' && !retorno) setCarregando(false)
        })
      })
    }).catch(erro => {
      if (!ativo) return
      setAviso(avisoAuth(erro))
      setCarregando(false)
    })
    if (retorno) {
      concluirRetorno().then(resultado => {
        if (!ativo) return
        setAviso(resultado.aviso)
        setRecuperar(!!resultado.recuperar)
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

  // Só age em quem ligou "sair sozinho" neste aparelho (perfil).
  const id = usuario?.id
  useEffect(() => { if (id) return vigiar(sair) }, [id])

  // Documentos legais: abrem com ou sem conta.
  if (PaginaLegal && paginas.some(p => p.rota === pagina)) return <PaginaLegal rota={pagina} />
  // Demonstração pública: dados fictícios, salvos só no aparelho. Não usa nem altera a sessão de quem tem conta.
  if (Object.hasOwn(demonstracoes, pagina)) return <Demonstracao id={demonstracoes[pagina]} />
  if (carregando) return <Esqueleto>Verificando acesso…</Esqueleto>
  if (usuario && codigo) return <Desafio {...{ usuario, sair }} />
  if (usuario && recuperar) return <NovaSenha {...{ usuario, sair }} pronto={() => setRecuperar(false)} />
  if (usuario && querTarefa) return <MinhasTarefas key={usuario.id} {...{ usuario, sair }} />
  if (comTarefas && usuario && retorno && !aviso && esperandoTarefa()) {
    window.location.replace(esperandoTarefa())
    return <Esqueleto>Abrindo a tarefa…</Esqueleto>
  }
  const portal = usuario && <Portal key={usuario.id} {...{ usuario, pagina, sair, aviso }} />
  if (usuario) return portal
  if (querTarefa) return <Login tarefa />
  if (pagina === '/login' || pagina === '/pf') return <Login />
  if (pagina === '/login-pj' || pagina === '/pj') return <Login pj />
  if (pagina === '/esqueci-senha') return <EsqueciSenha />
  if (pagina === '/esqueci-senha-pj') return <EsqueciSenha pj />
  if (pagina === '/cadastro') return <Cadastro />
  if (pagina === '/criar-conta-pj') return <CriaçãoConta pj />
  if (pagina === '/criar-conta') return <CriaçãoConta />
  return <Inicio aviso={aviso} />
}
