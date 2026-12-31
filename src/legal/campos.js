// Dados que só o responsável pelo Teu Sócio pode informar. Escreva entre as aspas de `valor`.
// Com todos preenchidos, some o aviso de versão provisória.
export const campos = {
  razaoSocial: { rotulo: 'Razão social ou nome do responsável', valor: '' },
  cnpj: { rotulo: 'CNPJ', valor: '' },
  endereco: { rotulo: 'Endereço completo', valor: '' },
  canalPrivacidade: { rotulo: 'E-mail de privacidade', valor: '', provisorio: 'nosso canal de atendimento' },
  canalSeguranca: { rotulo: 'E-mail para avisar de fraude ou vazamento', valor: '', provisorio: 'nosso canal de atendimento' },
  canalAssinatura: { rotulo: 'E-mail de atendimento da assinatura', valor: '', provisorio: 'nosso canal de atendimento' },
  // Só quando houver encarregado. Sem ele, a frase não aparece.
  encarregado: { rotulo: 'Nome e contato do encarregado', valor: '', opcional: true },
  dataVigencia: { rotulo: 'Data de publicação', valor: '' },
  faixaEtaria: { rotulo: 'Faixa etária e condições de acesso', valor: '', provisorio: 'será informada antes da abertura das contas' },
  envioEmail: { rotulo: 'Serviço que envia os e-mails da conta', valor: '', provisorio: 'Serviço de envio de e-mails, a ser informado antes da abertura das contas' },
  transferencia: { rotulo: 'Países de destino e mecanismo legal da transferência', valor: '' },
  prazoExclusao: { rotulo: 'Prazo para apagar os dados depois do encerramento', valor: '', provisorio: 'prazo a ser informado antes da abertura das contas' },
  prazoCopias: { rotulo: 'Prazo de descarte das cópias de segurança', valor: '', provisorio: 'Prazo a ser informado antes da abertura das contas' },
  gerenciarAssinatura: { rotulo: 'Caminho para gerenciar a assinatura', valor: '', provisorio: 'sua área de assinatura' },
  regrasPlanos: { rotulo: 'Período, último dia de acesso e devolução proporcional de cada plano', valor: '', provisorio: 'serão informadas na oferta, antes da contratação' },
  // Não aparece nas páginas. Preencha com a data só depois que o advogado aprovar os quatro textos.
  aprovacaoJuridica: { rotulo: 'Data da aprovação jurídica', valor: '' },
  // Escreva 'sim' quando a função estiver no site. As tarefas da equipe esperam uma mudança no banco (ver src/acesso/recursos.js).
  equipe: { rotulo: 'Tarefas da equipe no ar', valor: '', opcional: true },
  anexos: { rotulo: 'Anexos e botão do WhatsApp no ar', valor: 'sim', opcional: true },
}

export const faltando = (lista = campos) => Object.entries(lista).filter(([, c]) => !c.opcional && !c.valor.trim()).map(([id]) => id)
// As quatro se citam, então vão ao ar juntas ou não vão. Quem usa isto é o vite.config.js.
export const prontas = (lista = campos) => faltando(lista).length === 0

// Versão provisória, no ar enquanto o app não abre contas.
// Antes de ligar a criação de contas no site, preencha os campos ou troque `ativa` para false: o aviso deixaria de ser verdade.
export const provisoria = {
  ativa: true,
  data: '31 de dezembro de 2026',
  aviso: 'O Teu Sócio está em desenvolvimento. Neste site ainda não é possível criar conta nem assinar um plano. Hoje funciona só a demonstração, e o que você digita nela fica no seu aparelho. Este texto mostra as regras previstas para quando as contas abrirem. Antes disso, vamos publicar aqui quem é o responsável, o canal de atendimento, os prazos que faltam e a data em que o texto passa a valer.',
}
export const ehProvisoria = (lista = campos) => provisoria.ativa && !prontas(lista)
export const publicar = (lista = campos) => provisoria.ativa || prontas(lista)
