// Conta de e-mail SIMULADA, só na prévia de desenvolvimento. Nenhuma mensagem sai: serve para ver as telas.
// Endereço com "volta" no nome simula um e-mail devolvido.
export function criarCorreioFicticio() {
  let conexao = null, avisos = []
  const por = (t, pessoa, tipo) => {
    const devolve = pessoa?.email?.includes('volta')
    avisos = [{ id: crypto.randomUUID(), tarefaId: t.id, tipo, titulo: t.titulo, pessoa: pessoa?.nome || '', para: pessoa?.email || '', em: new Date().toISOString(), marca: JSON.stringify([t.pessoaId, t.titulo, t.detalhes, t.data, t.hora, t.prioridade]),
      ...(!pessoa?.email ? { situacao: 'falhou', erro: 'sem_email' } : devolve ? { situacao: 'devolvido', erro: 'devolvido' } : { situacao: conexao.provedor === 'resend' ? 'entregue' : 'enviado', erro: null }) }, ...avisos]
  }
  return {
    ficticio: true, retorno: 'https://exemplo.invalid/correio/retorno/SIMULADO',
    ler: async () => ({ conexao, avisos }),
    async enviar(empresa, id) {
      const t = empresa.tarefas.find(i => i.id === id)
      if (!conexao || !t || !t.avisar || t.situacao === 'concluida') return { enviados: 0 }
      const antes = avisos.find(a => a.tarefaId === id)
      const pessoa = empresa.equipe.find(p => p.id === t.pessoaId)
      if (antes?.marca !== JSON.stringify([t.pessoaId, t.titulo, t.detalhes, t.data, t.hora, t.prioridade])) por(t, pessoa, antes ? 'alterada' : 'atribuida')
      return { enviados: 1 }
    },
    async reenviar(id, empresa) {
      if (!conexao) return { erro: 'desligado' }
      const t = empresa.tarefas.find(i => i.id === id)
      por(t, empresa.equipe.find(p => p.id === t.pessoaId), 'atribuida')
      return {}
    },
    async conectarResend({ chave, remetente }) {
      if (!chave.startsWith('re_')) return { erro: 'chave' }
      conexao = { provedor: 'resend', remetente, erro: null, confirma: true }
      return { ok: true }
    },
    async conectarGoogle() { conexao = { provedor: 'google', remetente: 'empresa@example.com', erro: null, confirma: false }; return { ok: true } },
    async desconectar() { conexao = null; return {} },
  }
}
