import { useState } from 'react'
import { Header } from '../components/painel/Header'
import { fonteLocal } from '../components/painel/regras/fonte'
import { criarCorreioFicticio } from '../components/painel/regras/correioFicticio'
import { produtos } from '../components/painel/regras/produtos'

// Dados fictícios, salvos só no aparelho. Cada produto tem a própria demonstração.
const visitante = { id: 'demonstracao', email: 'visitante@exemplo.com', user_metadata: { full_name: 'Visitante' } }

// Nas demonstrações publicadas não há conta de e-mail. No desenvolvimento, uma simulada mostra as telas.
const criarCorreio = import.meta.env.DEV ? criarCorreioFicticio : () => null

export function Demonstracao({ id }) {
  const produto = produtos[id]
  const outro = produtos[id === 'pf' ? 'pj' : 'pf']
  const [fonte] = useState(() => fonteLocal(visitante, produto, localStorage, true))
  const [completa] = useState(() => ({ ...fonte, correio: criarCorreio() }))
  if (fonte.erro) return <main className="tela-sessao" role="alert">Não foi possível ler os dados deste navegador. Verifique o armazenamento e recarregue a página.</main>
  return <Header {...{ produto }} fonte={completa} usuario={visitante} outro={{ ...outro, href: outro.demo }} sair={() => window.location.assign('/')} />
}
