import { createContext } from 'react'
import { produtos } from './regras/produtos'

// Diz às peças compartilhadas em qual produto elas estão. Traz só textos e listas, nunca permissão.
export const ContextoProduto = createContext(produtos.pf)
