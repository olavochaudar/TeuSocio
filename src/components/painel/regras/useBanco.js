import { useEffect, useRef, useState } from 'react'
import { VERSAO_TEXTO } from './bancoFicticio'

// Estado da conexão com bancos. Sem `api`, a função fica desligada e nada aparece na tela.
export function useBanco(api, avisar) {
  const [dados, setDados] = useState(null)
  const [janela, setJanela] = useState(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState('')
  const [foco, setFoco] = useState(0)
  const andamento = useRef(false)

  useEffect(() => {
    api?.carregar().then(setDados).catch(e => avisar(e.message))
  }, [api, avisar])

  if (!api) return null

  async function carregar() {
    const novos = await api.carregar()
    setDados(novos)
    return novos
  }
  function abrir(nova) {
    setErro('')
    setJanela(nova)
  }
  // Um pedido por vez: dois toques seguidos não criam duas conexões.
  async function executar(nome, tarefa, falhou) {
    if (andamento.current) return
    andamento.current = true
    setOcupado(nome)
    setErro('')
    try {
      await tarefa()
    } catch (e) {
      falhou(e.message)
    } finally {
      andamento.current = false
      setOcupado('')
    }
  }

  return {
    dados, janela, erro, ocupado, foco, opcoes: api.opcoes,
    fechar: () => abrir(null),
    conectar: () => abrir({ tipo: 'autorizar' }),
    pedirSaida: conexao => abrir({ tipo: 'sair', conexao }),
    mostrar: () => {
      abrir(null)
      setFoco(n => n + 1)
    },
    focado: () => setFoco(0),
    autorizar: aceite => executar('conectar', async () => {
      const { intencao } = await api.iniciar({ aceite, versaoTexto: VERSAO_TEXTO })
      abrir({ tipo: 'banco', intencao })
    }, setErro),
    concluir: itemId => executar('conectar', async () => {
      await api.concluir({ intencao: janela.intencao, itemId })
      const { conexoes } = await carregar()
      abrir({ tipo: 'pronto', banco: conexoes.find(c => c.itemId === itemId)?.banco })
    }, setErro),
    atualizar: id => executar(id, async () => {
      const { resultado } = await api.sincronizar(id)
      if (resultado === 'falhou') throw new Error('O banco não respondeu. Seus lançamentos continuam aqui.')
      await carregar()
      avisar(resultado === 'recente' ? 'Essa conta foi verificada há poucos minutos.' : 'Lançamentos atualizados.')
    }, avisar),
    desconectar: () => executar(janela.conexao.id, async () => {
      const { revogacao } = await api.desconectar(janela.conexao.id)
      await carregar()
      abrir(null)
      avisar(revogacao === 'concluida' ? 'Conta desconectada e dados importados apagados.'
        : 'Dados importados apagados. O cancelamento no banco está em andamento.')
    }, setErro),
  }
}
