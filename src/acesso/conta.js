// Assinatura e exclusão da conta. O banco confere quem pede; a tela só mostra e pergunta.
export const PALAVRA = 'EXCLUIR'
const DIA = 86400000

export function contaNuvem(conexao) {
  async function rpc(nome, dados, por = conexao) {
    const { data, error } = await (await por).rpc(nome, dados)
    if (error) throw error
    return data
  }
  return {
    ler: () => rpc('conta_estado'),
    renovar: (ambiente, sim) => rpc('conta_renovacao', { p_ambiente: ambiente, p_renovar: sim }),
    // O banco só aceita de quem entrou há poucos minutos; `recente` é a entrada feita ao conferir a senha.
    excluir: recente => rpc('conta_excluir', undefined, recente),
    desistir: () => rpc('conta_desistir'),
  }
}

// Simulação para a demonstração no computador. Não fala com o banco e some ao recarregar.
export function contaFicticia(produto, agora = () => Date.now()) {
  const plano = { ambiente: 'ficticio', produto, situacao: 'ativa', valida_ate: new Date(agora() + 20 * DIA).toISOString(), cancelada_em: null }
  let excluir_em = null
  return {
    ficticia: true,
    ler: async () => ({ excluir_em, assinaturas: [{ ...plano }] }),
    renovar: async (_ambiente, sim) => { plano.cancelada_em = sim ? null : new Date(agora()).toISOString() },
    excluir: async () => { excluir_em ??= new Date(agora() + 7 * DIA).toISOString(); plano.cancelada_em ??= new Date(agora()).toISOString() },
    desistir: async () => { excluir_em = null },
  }
}

export const dataLonga = data => new Date(data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

// O que dizer e oferecer para cada assinatura.
export function resumoDe({ situacao, valida_ate, cancelada_em }, agora = Date.now()) {
  const emDia = ['teste', 'ativa'].includes(situacao) && new Date(valida_ate) > agora
  if (!emDia) return { emDia, texto: 'Esta assinatura não está ativa. Não há o que cancelar.' }
  const ate = dataLonga(valida_ate)
  if (cancelada_em) return { emDia, cancelada: true, texto: 'Assinatura cancelada. Você continua usando tudo até ' + ate + '.' }
  return { emDia, cancelada: false, texto: (situacao === 'teste' ? 'Período de teste até ' : 'Assinatura ativa até ') + ate + '.' }
}

export function avisoConta(erro) {
  if (/cobranca_externa/.test(erro?.message)) return 'Esta assinatura tem cobrança ligada e não pode ser cancelada por aqui ainda. Fale com o atendimento.'
  if (/conta_administradora/.test(erro?.message)) return 'A conta que administra o Teu Sócio não pode ser excluída por aqui.'
  if (erro?.code === 'PGRST202') return 'Esta função ainda não está ligada.'
  if (/entrada_antiga/.test(erro?.message)) return 'Para sua segurança, saia da conta, entre de novo e repita o pedido em até 10 minutos.'
  if (erro?.code === '42501') return 'Sua entrada venceu. Saia da conta, entre de novo e repita.'
  return 'Não foi possível concluir agora. Nada foi alterado. Tente de novo em instantes.'
}
