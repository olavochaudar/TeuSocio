// Conta de e-mail da empresa e histórico dos avisos. As chaves vão direto para o servidor e nunca voltam.
import { guardarIda, prepararGoogle } from './google.js'

export function correioNuvem({ cliente, ambiente, esperar, funcoes }) {
  async function pedir(corpo) {
    const { data, error } = await cliente.functions.invoke('correio', { body: { ambiente: ambiente.id, ...corpo } })
    return error || !data ? { erro: 'falhou' } : data
  }
  async function rpc(nome, dados) {
    const { data, error } = await cliente.rpc(nome, { p_ambiente: ambiente.id, ...dados })
    if (error) throw error
    return data
  }
  return {
    // Endereço que o chefe cadastra no Resend para receber as confirmações de entrega.
    retorno: funcoes + '/functions/v1/correio/retorno/' + ambiente.id,
    async ler() {
      const [conexao, avisos] = await Promise.all([rpc('correio_estado'),
        cliente.from('pj_avisos').select('id, tarefa_id, tipo, titulo, pessoa, para, situacao, erro, criado_em, enviado_em, entregue_em').eq('ambiente_id', ambiente.id).order('criado_em', { ascending: false }).limit(200)
          .then(({ data, error }) => { if (error) throw error; return data })])
      return { conexao, avisos: avisos.map(({ tarefa_id, criado_em, enviado_em, entregue_em, ...a }) => ({ ...a, tarefaId: tarefa_id, em: entregue_em || enviado_em || criado_em })) }
    },
    // Só manda o que o banco pôs na fila. Se a tarefa não foi salva, não há o que mandar.
    async enviar() {
      if (await esperar()) return { erro: 'nao_salva' }
      return pedir({ acao: 'enviar' })
    },
    async reenviar(tarefa) {
      if (await esperar()) return { erro: 'nao_salva' }
      const erro = await rpc('avisar_tarefa', { p_tarefa: tarefa }).catch(() => 'falhou')
      return erro ? { erro } : pedir({ acao: 'enviar' })
    },
    conectarResend: dados => pedir({ acao: 'resend', ...dados }),
    async conectarGoogle() {
      const { verificador, desafio } = await prepararGoogle()
      const r = await pedir({ acao: 'google-iniciar', desafio })
      if (r.erro) return r
      window.location.assign(guardarIda(r.url, verificador))
      return { saindo: true }
    },
    concluirGoogle: volta => pedir({ acao: 'google-concluir', ...volta }),
    desconectar: () => rpc('correio_desconectar').then(() => ({}), () => ({ erro: 'falhou' })),
  }
}
