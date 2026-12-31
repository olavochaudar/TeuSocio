// Os dois produtos do Teu Sócio. Cada um tem endereços, ferramentas e dados próprios.
import { categoriasPj, modulos, todasCategorias } from './dados.js'
import { telas } from './empresa.js'

const comuns = ['movimentos', 'agenda', 'tarefas', 'automatico', 'alertas', 'assistente', 'bancos', 'patrimonio', 'contas', 'dividas', 'relatorios', 'orcamento', 'metas', 'planejador']

export const produtos = {
  pf: {
    id: 'pf', area: 'pessoal', nome: 'Teu Sócio Pessoal', curto: 'Pessoal',
    rota: '/pf', login: '/login', cadastro: '/criar-conta', demo: '/demonstracao',
    modulos: ['cotidiano', ...comuns], inicial: ['cotidiano', ...comuns], fixas: [],
  },
  pj: {
    id: 'pj', area: 'negocio', nome: 'Teu Sócio Empresa', curto: 'Empresa',
    rota: '/pj', login: '/login-pj', cadastro: '/criar-conta-pj', demo: '/demonstracao-pj',
    // Orçamento, metas e planejador começam desligados na empresa; quem já usava continua com eles.
    modulos: comuns, inicial: comuns.filter(id => !['orcamento', 'metas', 'planejador'].includes(id)),
    // A visão da empresa é o início. As telas de gestão ficam sempre no menu.
    fixas: Object.keys(telas).filter(id => id !== 'empresa'),
  },
}
const nomesPj = { contas: 'A pagar e a receber', alertas: 'Central de Inteligência', patrimonio: 'Bens e dívidas da empresa' }
export const nomesDe = produto => Object.fromEntries(produto.modulos.map(id => [id, produto.id === 'pj' && nomesPj[id] || modulos[id]]))
// Cada produto oferece as próprias categorias. A que já está em uso aparece sempre, para não se perder na edição.
const foraDe = { pf: ['Vendas', 'Fornecedores', ...categoriasPj], pj: ['Casa', 'Lazer'] }
export const categoriasDe = (produto, atual) => todasCategorias.filter(c => c === atual || !foraDe[produto.id].includes(c))
export const produtoDaArea = area => area === 'negocio' ? 'pj' : 'pf'

// Tira do registro antigo, que misturava tudo, só o que é de um produto. O original não é alterado.
export function separar(antigo, produto) {
  const meu = i => produtoDaArea(i.area) === produto.id
  const { empresa: _empresa, filtro: _filtro, ...pessoa } = antigo.perfil
  const itens = antigo.itens.filter(meu)
  const planos = {}
  for (const [chave, plano] of Object.entries(antigo.rotina?.planos || {})) {
    const mes = chave.slice(0, 7), filtro = chave.slice(7)
    // O plano feito com "Tudo" vai para o pessoal, se não houver um só do pessoal.
    if (filtro === produto.area) planos[chave] = plano
    else if (filtro === 'todos' && produto.id === 'pf') planos[mes + 'pessoal'] ??= plano
  }
  const usa = { orcamento: itens.some(i => i.tipo === 'limite'), metas: itens.some(i => i.tipo === 'meta'), planejador: Object.keys(planos).length > 0 }
  return {
    versao: 3, itens,
    perfil: produto.id === 'pj' ? { ...pessoa, empresa: antigo.perfil.empresa || '' } : pessoa,
    modulos: antigo.modulos.filter(id => produto.inicial.includes(id) || usa[id] && produto.modulos.includes(id) || id === 'cartoes' || id === 'investimentos'),
    automatico: { fixos: (antigo.automatico?.fixos || []).filter(meu), palavras: antigo.automatico?.palavras || [] },
    rotina: { ...antigo.rotina, tarefas: (antigo.rotina?.tarefas || []).filter(meu), planos },
    ...(produto.id === 'pj' && antigo.empresa && { empresa: antigo.empresa }),
  }
}

export function novos(usuario, produto, itens = []) {
  const meta = usuario.user_metadata ?? {}
  return {
    versao: 3, itens, modulos: [...produto.inicial, 'cartoes'],
    perfil: { nome: meta.full_name || meta.name || '', ...(produto.id === 'pj' && { empresa: meta.empresa || '' }) },
  }
}
