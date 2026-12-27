import { useState } from 'react'
import { Header } from '../components/painel/Header'
import { fonteLocal } from '../components/painel/regras/fonte'
import { produtos } from '../components/painel/regras/produtos'

// Dados fictícios, salvos só no aparelho. Cada produto tem a própria demonstração.
const visitante = { id: 'demonstracao', email: 'visitante@exemplo.com', user_metadata: { full_name: 'Visitante' } }

export function Demonstracao({ id }) {
  const produto = produtos[id]
  const outro = produtos[id === 'pf' ? 'pj' : 'pf']
  const [fonte] = useState(() => fonteLocal(visitante, produto, localStorage, true))
  if (fonte.erro) return <main className="tela-sessao" role="alert">Não foi possível ler os dados deste navegador. Verifique o armazenamento e recarregue a página.</main>
  return <Header {...{ produto, fonte }} usuario={visitante} outro={{ ...outro, href: outro.demo }} sair={() => window.location.assign('/')} />
}
