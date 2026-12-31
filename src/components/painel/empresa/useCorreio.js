// Liga a tela de tarefas à conta de e-mail da empresa. Sem `fonte` (demonstração pública), nada é enviado.
import { useCallback, useEffect, useRef, useState } from 'react'
import { pegarVolta } from '../../../acesso/google'

const parado = { conexao: null, avisos: [], pronto: false, erro: '' }

export function useCorreio(fonte, ativo, atualizarTarefas) {
  const [estado, setEstado] = useState(parado)
  const [ocupado, setOcupado] = useState('')
  const [aviso, setAviso] = useState('')
  const vivo = useRef(true)
  const reler = useRef(atualizarTarefas)
  useEffect(() => { reler.current = atualizarTarefas })
  useEffect(() => { vivo.current = true; return () => { vivo.current = false } }, [])

  const ler = useCallback(async () => {
    if (!fonte) return
    try {
      const novo = await fonte.ler()
      if (vivo.current) setEstado({ ...novo, pronto: true, erro: '' })
    } catch {
      if (vivo.current) setEstado(e => ({ ...e, pronto: true, erro: 'Não foi possível carregar os avisos. Confira a internet e abra esta tela de novo.' }))
    }
  }, [fonte])

  useEffect(() => {
    if (!ativo) return
    let parar = false
    ;(async () => {
      const volta = fonte && pegarVolta()
      if (volta) {
        const r = volta.erro ? volta : await fonte.concluirGoogle(volta).catch(() => ({ erro: 'falhou' }))
        if (!parar) setAviso(r.erro || 'conectado')
      }
      if (parar) return
      // O funcionário pode ter marcado o andamento pelo celular dele.
      reler.current?.()
      ler()
    })()
    return () => { parar = true }
  }, [ativo, fonte, ler])

  async function fazer(nome, acao) {
    setOcupado(nome)
    const r = await acao().catch(() => ({ erro: 'falhou' }))
    await ler()
    if (vivo.current) setOcupado('')
    return r
  }
  return {
    ...estado, ocupado, aviso, setAviso, existe: !!fonte, ficticio: !!fonte?.ficticio, retorno: fonte?.retorno,
    ligado: !!estado.conexao && !estado.conexao.erro,
    enviar: (empresa, id) => fazer('enviar', () => fonte.enviar(empresa, id)),
    reenviar: (id, empresa) => fazer(id, () => fonte.reenviar(id, empresa)),
    conectarResend: d => fazer('conectar', () => fonte.conectarResend(d)),
    conectarGoogle: () => fazer('conectar', () => fonte.conectarGoogle()),
    desconectar: () => fazer('conectar', () => fonte.desconectar()),
  }
}
