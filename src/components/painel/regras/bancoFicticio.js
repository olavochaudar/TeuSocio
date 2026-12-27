import { iso } from './dados.js'

// SINTÉTICO: banco de demonstração que só existe na prévia. Não acessa a internet nem conta real.
// Responde como o servidor do Open Finance: iniciar, concluir, sincronizar, desconectar e carregar.
export const VERSAO_TEXTO = '2026-12-25'
export const bancosFicticios = [
  { id: 'pessoal', area: 'pessoal', nome: 'Banco Fictício', detalhe: 'Conta pessoal de exemplo' },
  { id: 'empresa', area: 'negocio', nome: 'Banco Fictício Empresas', detalhe: 'Conta de empresa de exemplo' },
]

// [dias a partir de hoje, descrição, centavos, direção, natureza, situação]
const exemplos = {
  pessoal: {
    lancamentos: [
      [0, 'Padaria Exemplo', 2350, 'saida', 'gasto', 'pendente'],
      [-1, 'Transferência recebida', 25000, 'entrada', 'transferencia'],
      [-2, 'Mercado Exemplo', 18790, 'saida', 'gasto'],
      [-3, 'Transferência enviada', 30000, 'saida', 'transferencia'],
      [-5, 'Farmácia Exemplo', 6480, 'saida', 'compra_cartao'],
      [-6, 'Salário', 420000, 'entrada', 'receita'],
      [-8, 'Posto Exemplo', 15000, 'saida', 'compra_cartao'],
    ],
    faturas: [[9, 74360, 0], [-21, 68215, 68215]],
    novo: [0, 'Livraria Exemplo', 5990, 'saida', 'compra_cartao', 'pendente'],
  },
  empresa: {
    lancamentos: [
      [0, 'Venda na maquininha', 48900, 'entrada', 'receita', 'pendente'],
      [-1, 'Fornecedor Exemplo', 132000, 'saida', 'gasto'],
      [-2, 'Venda na maquininha', 76350, 'entrada', 'receita'],
      [-4, 'Transferência entre contas', 80000, 'saida', 'transferencia'],
      [-7, 'Gráfica Exemplo', 21500, 'saida', 'compra_cartao'],
    ],
    faturas: [[12, 98740, 0]],
    novo: [0, 'Venda no balcão', 32000, 'entrada', 'receita', 'pendente'],
  },
}

const ESPERA = 5 * 60_000

// Com `area`, a pessoa só vê e conecta contas daquele produto.
export function criarBancoFicticio(memoria, agora = () => new Date(), area) {
  const opcoes = bancosFicticios.filter(b => !area || b.area === area)
  const chave = 'teusocio:banco-ficticio:v1'
  const intencoes = new Set()
  const ler = () => {
    try {
      const guardado = JSON.parse(memoria.getItem(chave))
      return Array.isArray(guardado) ? guardado : []
    } catch {
      return []
    }
  }
  const guardar = conexoes => memoria.setItem(chave, JSON.stringify(conexoes))
  const dia = delta => {
    const data = agora()
    data.setDate(data.getDate() + delta)
    return iso(data)
  }
  const lancamento = (conexao, n, [delta, descricao, valor_centavos, direcao, natureza, situacao = 'confirmada']) =>
    ({ id: conexao + ':l' + n, data: dia(delta), descricao, valor_centavos, direcao, natureza, situacao })
  const achar = (conexoes, id) => {
    const conexao = conexoes.find(c => c.id === id)
    if (!conexao) throw new Error('Essa conta já foi desconectada.')
    return conexao
  }

  return {
    opcoes,
    async iniciar({ aceite, versaoTexto }) {
      if (aceite !== true || versaoTexto !== VERSAO_TEXTO) throw new Error('Marque a autorização para continuar.')
      const intencao = crypto.randomUUID()
      intencoes.add(intencao)
      return { intencao }
    },
    async concluir({ intencao, itemId }) {
      const modelo = Object.hasOwn(exemplos, itemId) && exemplos[itemId]
      if (!modelo || !opcoes.some(b => b.id === itemId) || !intencoes.has(intencao)) throw new Error('A autorização venceu. Comece de novo.')
      const conexoes = ler()
      if (conexoes.some(c => c.itemId === itemId)) throw new Error('Essa conta já está conectada.')
      const id = crypto.randomUUID()
      guardar([...conexoes, {
        id, itemId, banco: bancosFicticios.find(b => b.id === itemId).nome, atualizada: agora().toISOString(),
        lancamentos: modelo.lancamentos.map((l, n) => lancamento(id, n, l)),
        faturas: modelo.faturas.map(([delta, total_centavos, pago_centavos], n) =>
          ({ id: id + ':f' + n, vencimento: dia(delta), total_centavos, pago_centavos })),
      }])
      intencoes.delete(intencao)
      return { resultado: 'atualizada' }
    },
    async sincronizar(id) {
      const conexoes = ler()
      const conexao = achar(conexoes, id)
      // A primeira busca manual sempre traz algo, para mostrar o caminho sem esperar.
      if (conexao.buscas && agora() - new Date(conexao.atualizada) < ESPERA) return { resultado: 'recente' }
      const novo = lancamento(id, 'novo', exemplos[conexao.itemId].novo)
      const confirmados = conexao.lancamentos.map(l => ({ ...l, situacao: 'confirmada' }))
      const lancamentos = confirmados.some(l => l.id === novo.id) ? confirmados : [novo, ...confirmados]
      guardar(conexoes.map(c => c.id === id ? { ...c, lancamentos, buscas: 1, atualizada: agora().toISOString() } : c))
      return { resultado: 'atualizada' }
    },
    async desconectar(id) {
      const conexoes = ler()
      achar(conexoes, id)
      guardar(conexoes.filter(c => c.id !== id))
      return { revogacao: 'concluida' }
    },
    async carregar() {
      const conexoes = ler().filter(c => opcoes.some(b => b.id === c.itemId))
      const juntar = (campo, data) => conexoes.flatMap(c => c[campo].map(i => ({ ...i, banco: c.banco })))
        .sort((a, b) => b[data].localeCompare(a[data]))
      return {
        conexoes: conexoes.map(c => ({ id: c.id, itemId: c.itemId, banco: c.banco, ultima_atualizacao: c.atualizada })),
        faturas: juntar('faturas', 'vencimento'),
        lancamentos: juntar('lancamentos', 'data'),
      }
    },
  }
}
