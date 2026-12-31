// Tarefas que o chefe passa para a equipe. São da empresa, separadas da lista pessoal da Rotina.
export const LIMITE_DETALHES = 2000
export const prioridades = { baixa: 'Baixa', normal: 'Normal', urgente: 'Urgente' }
export const situacoes = { a_fazer: 'A fazer', fazendo: 'Em andamento', concluida: 'Concluída' }
export const permissoes = { nenhuma: 'Só recebe os e-mails', ver: 'Abre as próprias tarefas no app', atualizar: 'Abre e marca o andamento' }
export const PERMISSAO_NOVA = 'atualizar'
const peso = { urgente: 0, normal: 1, baixa: 2 }

export const estaFeita = t => t.situacao === 'concluida'
export function listarTarefas(tarefas, hoje, { pessoaId = '', feitas = false } = {}) {
  const chave = t => t.data + (t.hora || '99')
  return tarefas.filter(t => estaFeita(t) === feitas && (!pessoaId || t.pessoaId === pessoaId))
    .map(t => ({ ...t, atrasada: !estaFeita(t) && t.data < hoje }))
    .sort((a, b) => feitas ? b.data.localeCompare(a.data)
      : b.atrasada - a.atrasada || (peso[a.prioridade] ?? 1) - (peso[b.prioridade] ?? 1) || chave(a).localeCompare(chave(b)))
}

export const tiposDeAviso = { atribuida: 'Nova tarefa', alterada: 'Tarefa alterada', retirada: 'Tarefa retirada', lembrete: 'Lembrete de prazo', atrasada: 'Prazo vencido' }
// [texto, tom]. "Enviado" quer dizer que o serviço aceitou; só "Entregue" confirma a chegada.
export const situacoesDeAviso = {
  fila: ['Na fila', 'espera'], enviando: ['Enviando', 'espera'], enviado: ['Enviado', 'bom'], entregue: ['Entregue', 'bom'],
  devolvido: ['Não chegou', 'ruim'], falhou: ['Falhou', 'ruim'], cancelado: ['Cancelado', 'neutro'],
}
export const erros = {
  desligado: 'Conecte uma conta de e-mail para enviar.',
  sem_email: 'Falta o e-mail desta pessoa.',
  na_fila: 'Este aviso já está na fila.',
  limite: 'Muitos pedidos em pouco tempo. Espere um pouco e tente de novo.',
  cota: 'O limite de envios da sua conta de e-mail acabou por hoje ou pelo mês. O app tenta de novo.',
  sem_permissao: 'Não foi possível confirmar seu acesso. Recarregue a página e confira sua assinatura.',
  nao_salva: 'A tarefa não foi salva na sua conta, então nada foi enviado.',
  chave: 'O Resend recusou a chave. Crie outra e conecte de novo.',
  dominio: 'O domínio do remetente não está verificado no Resend. Confira lá os registros SPF e DKIM.',
  dmarc: 'Falta o registro DMARC no domínio. Crie um registro TXT chamado _dmarc com o valor v=DMARC1; p=none; e tente de novo mais tarde.',
  remetente: 'Confira o endereço do remetente. Use algo como tarefas@suaempresa.com.br.',
  retorno: 'O código de confirmação começa com whsec_. Confira ou deixe em branco.',
  google: 'O Google não liberou o envio. Tente de novo e marque a permissão de enviar e-mails.',
  google_desligado: 'A conexão com o Google ainda não está disponível no Teu Sócio.',
  acesso_google: 'O Google encerrou o acesso. Conecte a conta de novo.',
  incerto: 'Não deu para saber se o e-mail saiu. Confira os enviados do seu Gmail antes de reenviar.',
  recusado: 'O serviço de e-mail recusou a mensagem. Confira o endereço da pessoa.',
  devolvido: 'O e-mail voltou. Confira o endereço da pessoa.',
  spam: 'A pessoa marcou o e-mail como indesejado.',
  falhou: 'Não deu certo agora. Tente de novo em instantes.',
}
export const erroDe = codigo => codigo ? erros[codigo] || erros.falhou : ''
