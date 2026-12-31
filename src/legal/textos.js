// Os quatro documentos legais. Só descrevem o que o app faz hoje: ao criar ou retirar uma função, atualize aqui.
// {{campo}} vem de campos.js. "{{?campo}}" no início da linha: só com o campo preenchido. "{{!campo}}": só com ele vazio. A minuta completa e as notas de revisão ficam fora do repositório.

const privacidade = `
## 1. Quem somos
{{?razaoSocial}} O Teu Sócio é operado por {{razaoSocial}}, CNPJ {{cnpj}}, com sede em {{endereco}}. Para falar sobre seus dados, use {{canalPrivacidade}}.
{{!razaoSocial}} O Teu Sócio é um aplicativo brasileiro de organização financeira, ainda em desenvolvimento. Os dados completos do responsável serão informados aqui antes da abertura das contas.
{{?encarregado}} O contato do encarregado é {{encarregado}}.

## 2. Quais dados tratamos
Recebemos dados de você, da empresa que cadastra você na equipe ou como contato e dos dispositivos usados para acessar a plataforma. As categorias variam conforme a conta e os recursos usados.
- **Cadastro e autenticação.** Nome, e-mail, nome da empresa na conta empresarial, identificadores da conta e dados de sessão. A senha é guardada em uma forma não reversível, usada só para verificar o acesso. Se você entrar com Google, Facebook ou Apple, recebemos deles seu nome, seu e-mail e, quando houver, o endereço da sua foto.
- **Perfil.** A foto é opcional e pode ser removida a qualquer momento.
- **Conta pessoal.** Receitas, despesas, categorias, orçamento, contas, cartões, dívidas, bens, metas, tarefas e vencimentos que você escolher registrar. Não pedimos número de cartão nem de conta bancária.
- **Conta empresarial.** Nome da empresa, receitas, despesas, contas a pagar e a receber e relatórios. Também os dados que a empresa registra sobre a equipe (nome, função, vínculo, valor pago e data de início) e sobre clientes e fornecedores (nome, telefone, e-mail e anotações).
- **Assinatura.** Plano, situação e validade.
- **Uso e segurança.** Endereço IP, datas e horários de acesso, navegador, sistema do aparelho e eventos técnicos necessários para detectar falhas e acessos indevidos.
- **Atendimento.** Suas mensagens para nós.
{{?equipe}} - **Tarefas da equipe.** E-mail do funcionário, tarefas passadas a ele e os dados necessários para entregar os avisos por e-mail.
{{?anexos}} Notas e recibos anexados ficam somente no aparelho em que você os guardou. Não recebemos uma cópia.
Não pedimos senhas de banco nem de e-mail. Registre apenas o necessário. Não inclua dados íntimos, de saúde, documentos ou informações de terceiros que não sejam pertinentes ao serviço.

## 3. Por que utilizamos os dados e com qual fundamento
- **Conta, relatórios e suporte.** Usamos cadastro, lançamentos e pedidos de atendimento para executar o contrato com você ou atender a uma solicitação sua antes de contratar. Quando uma empresa define a finalidade do uso de dados de terceiros, aplica-se a seção 4.
- **Assinatura e registros obrigatórios.** Usamos os dados da assinatura para liberar o plano contratado, tratar contestações e processar devoluções. Mantemos os registros exigidos por lei para cumprir obrigações legais ou regulatórias.
- **Segurança.** Usamos registros de acesso e sinais de tentativas indevidas para prevenir fraudes e investigar incidentes. Cumprimos as obrigações legais de segurança. Para medidas adicionais com dados não sensíveis, avaliamos a necessidade e o impacto sobre você antes de usar o legítimo interesse.
- **Diagnóstico de falhas.** Priorizamos informações que não identificam você. Quando um erro exige registros identificáveis, limitamos o uso ao necessário para executar o serviço ou, quando cabível, ao nosso legítimo interesse, após ponderar os seus direitos.
- **Defesa de direitos.** Em processos judiciais, administrativos ou arbitrais, podemos usar somente os registros necessários.
Hoje não usamos seus dados para publicidade nem enviamos comunicações promocionais. Se isso mudar, pediremos uma autorização separada, que você poderá retirar quando quiser.
Os dados indispensáveis são identificados no cadastro ou na função correspondente. A falta deles pode impedir apenas o recurso que depende deles.

## 4. Contas pessoais e empresariais
As contas pessoal e empresarial são ambientes separados, mesmo quando usam o mesmo e-mail. Participar da equipe de uma empresa não dá a ela acesso à sua conta pessoal.
{{?equipe}} Quem recebe tarefas de uma empresa vê somente as próprias tarefas, conforme a permissão dada por ela.
Quando decidimos para que e como usar os dados, como na administração das contas e das assinaturas, atuamos como controladores. Quando uma empresa cadastra dados da equipe, de clientes ou de fornecedores, ela normalmente decide a finalidade e atua como controladora. Ao processar esses dados seguindo as instruções dela, atuamos como operadores.
A empresa deve definir a base legal para usar esses dados, informar as pessoas sobre esse uso e manter as permissões da equipe atualizadas. O Teu Sócio responde pelas obrigações que lhe cabem, inclusive quando atua por instrução da empresa.

## 5. Bancos e movimentação de dinheiro
O Teu Sócio não se conecta ao seu banco. Os lançamentos são digitados por você ou importados de um arquivo que você escolhe. Não iniciamos Pix, transferências, pagamentos ou empréstimos em seu nome.

## 6. Com quem compartilhamos informações
Não vendemos dados pessoais. Compartilhamos apenas o necessário para as finalidades informadas, com base legal aplicável.
| Quem recebe | Para quê | Quais dados |
| Supabase | Banco de dados e entrada na conta | Cadastro, registros, sessões e dados de acesso |
| Netlify | Hospedagem do site | Endereço IP e dados técnicos do acesso |
| Google Fonts | Letra usada no site | Endereço IP e dados técnicos do acesso |
| Google, Facebook ou Apple | Entrada com a conta deles, se você escolher | Confirmação de quem você é |
| {{envioEmail}} | E-mails de confirmação e de troca de senha | Nome e e-mail |
{{?equipe}} | Resend ou Gmail, conforme a escolha da empresa | Avisos de tarefas da equipe | Nome e e-mail do funcionário, e-mail do responsável e conteúdo da tarefa |
{{?anexos}} Se você tocar no botão do WhatsApp na ficha de um contato, o aplicativo dele será aberto com o número daquele contato.
Também podemos compartilhar dados com autoridades competentes, quando houver dever legal ou ordem válida, ou para defesa de direitos nos limites da lei.
Exigimos garantias de proteção adequadas aos serviços contratados. Quando o terceiro for controlador independente, aplicam-se também as regras de privacidade dele, sem afastar as responsabilidades legais do Teu Sócio.

## 7. Assistente e cálculos automáticos
O assistente, os alertas e as projeções usam regras de cálculo do próprio aplicativo. Não enviamos seus dados a fornecedores de inteligência artificial. As respostas podem conter erros: confira com os registros originais. Elas não substituem orientação contábil, fiscal ou de investimento.
Não tomamos decisões exclusivamente automatizadas para aprovar, pontuar ou classificar você. Bloqueios temporários após várias senhas erradas servem para proteger a conta, e você pode pedir a revisão pelo atendimento.

## 8. Cookies e tecnologias semelhantes
A [Política de Cookies](/cookies) mostra o que fica guardado no seu aparelho, para que serve e como apagar.

## 9. Transferências internacionais
{{?transferencia}} Alguns prestadores da seção 6 podem hospedar ou processar informações fora do Brasil. Destinos e mecanismo legal: {{transferencia}}. As transferências seguem os mecanismos autorizados pela LGPD e pela regulamentação da ANPD. Você pode pedir mais informações sobre elas em {{canalPrivacidade}}.
{{!transferencia}} Alguns prestadores da seção 6 podem hospedar ou processar informações fora do Brasil. Os destinos e o mecanismo legal serão informados aqui antes da abertura das contas. As transferências seguem os mecanismos autorizados pela LGPD e pela regulamentação da ANPD. Você pode pedir mais informações sobre elas pelo canal de atendimento.

## 10. Segurança e conservação
Limitamos o acesso por conta, empresa e permissão. Protegemos as credenciais e as comunicações e limitamos tentativas seguidas de entrada. Você pode ativar a verificação em duas etapas e desconectar aparelhos no seu perfil. Somente pessoas autorizadas podem acessar dados para tarefas administrativas necessárias. Nenhum sistema é imune a falhas ou ataques. Continuamos responsáveis por prevenir e tratar incidentes e por reparar danos nos casos previstos em lei.
Mantemos os dados enquanto forem necessários para prestar o serviço. Depois, eliminamos ou anonimizamos o que não precisar ser conservado.
| Dado | Por quanto tempo |
| Cadastro e registros financeiros | Enquanto a conta existir. Após o encerramento: {{prazoExclusao}} |
| Sessão de acesso | Até 30 dias, ou 7 dias sem uso |
{{?equipe}} | Histórico de avisos de tarefas por e-mail | Até 1 ano |
| Registros de acesso ao aplicativo | 6 meses, sob sigilo, quando se aplica o art. 15 do Marco Civil da Internet |
| Documentos fiscais e registros para exercer direitos | Pelo prazo legal, com acesso restrito |
| Cópias de segurança | {{prazoCopias}} |

### 10.1. Vazamentos de dados e ataques cibernéticos
{{?canalSeguranca}} Se você suspeitar de um acesso indevido, avise-nos por {{canalSeguranca}} ou por {{canalPrivacidade}}. Informe o que percebeu e o horário aproximado. Não envie senhas nem códigos de verificação. Se sua senha puder ter sido exposta, troque-a pelo site oficial e também nos demais serviços em que a utilizou. Se identificar uma transação bancária que não reconhece, contate seu banco pelos canais oficiais.
{{!canalSeguranca}} Se você suspeitar de um acesso indevido, avise-nos pelo canal de atendimento. Informe o que percebeu e o horário aproximado. Não envie senhas nem códigos de verificação. Se sua senha puder ter sido exposta, troque-a pelo site oficial e também nos demais serviços em que a utilizou. Se identificar uma transação bancária que não reconhece, contate seu banco pelos canais oficiais.
**Como respondemos.** Ao identificar sinais de vazamento, invasão de conta ou ataque que altere, apague ou bloqueie o acesso aos dados, investigaremos o ocorrido e adotaremos medidas para conter o incidente. Conforme o caso, poderemos encerrar sessões suspeitas, restringir acessos e restaurar informações a partir de cópias de segurança. Avaliaremos quais dados e pessoas foram afetados e corrigiremos as falhas identificadas.
**Quando avisaremos você.** Se atuarmos como controladores e o incidente puder causar risco ou dano relevante aos titulares, comunicaremos a ocorrência à ANPD e às pessoas afetadas. Pela [regra geral da ANPD](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024), o prazo é de três dias úteis a partir do momento em que soubermos que o incidente afetou dados pessoais, salvo se houver prazo específico aplicável.
Sempre que possível, avisaremos diretamente cada pessoa afetada. Explicaremos quando soubemos do incidente, quais tipos de dados foram atingidos, os riscos e impactos possíveis, as medidas de proteção e as providências tomadas. Indicaremos como se proteger e onde tirar dúvidas. Se houver atraso, explicaremos o motivo. Se não pudermos identificar ou contatar todos os afetados, também divulgaremos o aviso em destaque nos canais públicos pelo prazo regulamentar.
Quando tratarmos os dados como operadores de uma empresa cliente, informaremos a empresa controladora sem demora injustificada e forneceremos as informações necessárias para que ela avalie os riscos e faça as comunicações cabíveis.

## 11. Seus direitos
Conforme a LGPD e as condições de cada direito, você pode solicitar:
- confirmação de que tratamos informações a seu respeito e acesso aos dados;
- correção de informações incorretas ou desatualizadas;
- bloqueio, anonimização ou exclusão de dados excessivos, desnecessários ou tratados em desacordo com a lei;
- portabilidade, observadas as regras aplicáveis;
- eliminação dos dados tratados com consentimento, ressalvadas as hipóteses legais de conservação;
- informação sobre compartilhamentos e sobre a possibilidade de recusar consentimento e suas consequências;
- retirada de consentimento e oposição ao tratamento irregular;
- revisão de decisões exclusivamente automatizadas nas situações previstas em lei.
Envie o pedido gratuitamente para {{canalPrivacidade}}, inclusive para receber uma cópia dos seus dados, excluir a conta ou se você perdeu o acesso a ela. Podemos pedir uma confirmação de identidade proporcional ao risco. Se atuarmos como operadores de uma empresa cliente, ajudaremos a encaminhar e atender o pedido com a controladora.
Para confirmação ou acesso, a regra geral é dar uma resposta simplificada imediatamente ou fornecer uma declaração completa em até 15 dias do pedido. Os demais pedidos seguem os respectivos prazos legais. Se não pudermos atender integralmente, explicaremos o motivo. Caso a questão não seja resolvida, você poderá recorrer aos [canais oficiais da ANPD](https://www.gov.br/anpd/pt-br/canais_atendimento/cidadao-titular-de-dados/denuncia-peticao-de-titular-referente-lgpd).

## 12. Crianças e adolescentes
As condições de idade e de representação constam nos [Termos de Uso](/termos-de-uso). Se tratarmos dados de crianças ou adolescentes, consideraremos o melhor interesse de cada pessoa e adotaremos as proteções aplicáveis à idade. Se identificar dados de um menor usados de forma inadequada, avise por {{canalPrivacidade}} para que possamos verificar o caso, restringir o acesso e corrigir ou eliminar os dados quando cabível.

## 13. Atualizações e contato
Podemos atualizar esta política para refletir mudanças legítimas no serviço ou na lei. A versão vigente e sua data ficam nesta página. Alterações relevantes serão comunicadas em destaque, e novas autorizações serão solicitadas quando forem necessárias. Estar ciente desta política não equivale a um consentimento genérico para qualquer uso de dados.
{{?canalPrivacidade}} - **Privacidade e direitos dos titulares:** {{canalPrivacidade}}
{{?canalSeguranca}} - **Suspeitas de fraude ou vazamento:** {{canalSeguranca}}
{{?razaoSocial}} - **Responsável pela plataforma:** {{razaoSocial}}, CNPJ {{cnpj}}
{{!canalPrivacidade}} O canal de atendimento e os dados do responsável serão publicados aqui antes da abertura das contas.
`

const cookies = `
## 1. O que fica no seu dispositivo
Cookies são pequenos arquivos que o navegador guarda a pedido de um site. O armazenamento do próprio navegador tem uma função parecida, e é ele que o Teu Sócio usa para manter sua sessão aberta. Esta política cobre as duas formas.

## 2. O que usamos hoje
Usamos apenas o necessário para o aplicativo funcionar e para lembrar ajustes que você mesmo fez. Não usamos tecnologias de medição de uso nem de publicidade. O aviso de cookies só pergunta se você aceitaria a medição de uso no futuro.
| Nome | Para que serve | Por quanto tempo |
| sb-…-auth-token e itens com início sb- | Manter você conectado e concluir a entrada com segurança | Até sair da conta. A sessão perde a validade em até 30 dias, ou 7 dias sem uso |
| teusocio:tentativas | Contar senhas erradas neste aparelho e pausar novas tentativas | A contagem vale por 1 hora |
| teusocio:sair-sozinho e teusocio:ultimo-uso | Sair da conta após 30 minutos sem uso, se você ligar essa opção | Até você apagar os dados do site |
{{?equipe}} | teusocio:tarefa | Lembrar qual tarefa abrir depois da entrada | Vale por 1 dia |
| teusocio:produto, teusocio:abertura e teusocio:recarga | Voltar à tela certa e não repetir a abertura | Até fechar a aba |
{{?equipe}} | teusocio:google | Concluir a conexão do Gmail da empresa | Até fechar a aba |
| teusocio:cookies | Lembrar se você aceitou ou recusou a medição de uso | Até você apagar os dados do site |
| teusocio:menu | Lembrar se o menu lateral está aberto ou fechado | Até você apagar os dados do site |
{{?anexos}} | teusocio-anexos | Guardar notas e recibos anexados na área da empresa, só neste aparelho | Até você remover o anexo ou apagar os dados do site |
| teusocio:pf:v3:demonstracao e teusocio:pj:v3:demonstracao | Guardar o que você digita na demonstração | Até você apagar os dados do site |
Esses itens são definidos pelo Teu Sócio. O item de sessão é usado para falar com o Supabase, que cuida da entrada na conta. A [Política de Privacidade](/privacidade) informa quem são os prestadores e se há envio de dados para fora do Brasil.

## 3. Como apagar
Você pode sair da conta para encerrar a sessão ou apagar os dados do site nas configurações do navegador. Isso não exclui os registros guardados na sua conta.
{{?anexos}} **Atenção aos anexos.** Notas e recibos ficam somente no aparelho. Se você apagar os dados do site, eles serão perdidos.
Se você bloquear o armazenamento do navegador, a entrada na conta pode não funcionar.

## 4. Se passarmos a usar tecnologias opcionais
No aviso de cookies, você pode aceitar ou recusar a medição de uso. Hoje ela não existe, então aceitar não ativa nada. Se recusar ou não responder, ela continuará desligada para você. Se um dia for ligada, antes informaremos aqui a ferramenta, os dados e o prazo e pediremos que você confirme.
Publicidade também só será ativada depois da sua autorização, separada por finalidade. As opções virão desligadas, e recusar será tão fácil quanto aceitar. Fechar o aviso ou continuar navegando não valerá como autorização. Você pode mudar de ideia a qualquer momento no fim desta página, sem perder o acesso às funções essenciais.
Não enviaremos saldos, extratos ou descrições de lançamentos a ferramentas de medição ou publicidade.

## 5. Dúvidas
{{?canalPrivacidade}} Fale conosco por {{canalPrivacidade}}. O Teu Sócio é operado por {{razaoSocial}}, CNPJ {{cnpj}}.
{{!canalPrivacidade}} O canal de atendimento será publicado aqui antes da abertura das contas.
`

const termos = `
## 1. O que você está contratando
O Teu Sócio ajuda a organizar as finanças pessoais e empresariais. Você pode registrar receitas e despesas, acompanhar vencimentos e consultar relatórios conforme o plano escolhido. A oferta apresentada antes da contratação identifica os recursos incluídos, os limites de uso e a data de liberação do acesso.
Os relatórios dependem da qualidade e da atualização dos dados. Confira valores e vencimentos na fonte original antes de tomar decisões. Registrar uma conta como paga no aplicativo não quita o boleto. Lembretes não substituem o acompanhamento dos vencimentos. Se um cálculo parecer incorreto, informe o período e a tela afetada para que possamos investigar.
O Teu Sócio não movimenta seu dinheiro. Respostas do assistente, alertas e projeções são cálculos automáticos, podem conter erros e não substituem orientação profissional contábil, fiscal ou de investimentos.

## 2. Quem pode usar a conta
Para contratar, você precisa ter capacidade legal ou estar devidamente representado ou assistido, conforme o caso. Faixa etária atendida: {{faixaEtaria}}. Ao contratar por uma empresa, confirme que tem autorização para representá-la e assumir os compromissos do plano.
Mantenha seu cadastro atualizado, use uma senha exclusiva e não compartilhe códigos de acesso. Se suspeitar de invasão, avise-nos por {{canalSeguranca}} e siga a [seção 10.1 da Política de Privacidade](/privacidade#10-1-vazamentos-de-dados-e-ataques-ciberneticos). A comunicação nos ajuda a conter danos e não significa que você assumiu a responsabilidade pelo incidente.
Nas contas empresariais, o responsável deve conceder apenas as permissões necessárias e retirar o acesso de quem sair da equipe. A empresa precisa ter autorização ou outro fundamento legal para cadastrar dados de terceiros. Cabe ao Teu Sócio aplicar as permissões, proteger os ambientes e cumprir as obrigações que lhe competem.

## 3. Uso permitido e direitos sobre o conteúdo
Você recebe uma licença limitada para usar o aplicativo nas condições do plano. O software, a marca e os materiais da plataforma pertencem ao Teu Sócio ou aos respectivos titulares. Você pode utilizar os relatórios gerados com seus dados para fins pessoais ou profissionais legítimos.
Você mantém os direitos que possui sobre as informações e os documentos inseridos. O Teu Sócio poderá armazená-los, processá-los e reproduzi-los na medida necessária para prestar o serviço, protegê-lo e cumprir obrigações legais, conforme a [Política de Privacidade](/privacidade). Os direitos das pessoas a quem os dados se referem permanecem preservados.
É proibido usar a plataforma para fraudes, acessar contas sem autorização, tentar contornar permissões, distribuir código malicioso, prejudicar o serviço ou revender acessos sem autorização. Para relatar uma falha de segurança, use {{canalSeguranca}}, sem acessar nem divulgar dados de outras pessoas.

## 4. Planos, preços e renovação
Antes de pagar, você verá o valor total, eventuais custos adicionais, a frequência da cobrança, a duração do plano, as formas de pagamento, a data da próxima cobrança e as regras de cancelamento. Se houver teste gratuito, informaremos quando termina, se haverá conversão para um plano pago e o valor que dependerá da sua autorização.
Você poderá revisar e corrigir os dados antes de confirmar. Após a contratação, enviaremos a confirmação e disponibilizaremos uma cópia dos Termos e da oferta que você poderá salvar. O aceite dos Termos não autoriza publicidade nem cookies opcionais.
{{?gerenciarAssinatura}} A renovação automática só ocorrerá se tiver sido informada e autorizada. Você pode desativá-la antes da próxima renovação por {{gerenciarAssinatura}} ou pelo atendimento, em {{canalAssinatura}}. Se você escolher um plano anual parcelado, as parcelas dividem o preço de um único ano de serviço. Cada parcela não representa uma nova assinatura mensal.
{{!gerenciarAssinatura}} A renovação automática só ocorrerá se tiver sido informada e autorizada. Você pode desativá-la antes da próxima renovação na sua área de assinatura ou pelo canal de atendimento. Se você escolher um plano anual parcelado, as parcelas dividem o preço de um único ano de serviço. Cada parcela não representa uma nova assinatura mensal.
Respeitaremos o preço e as condições contratadas para o período vigente. Antes de um novo período, informaremos qualquer proposta de alteração de preço, a data de início e como recusar a renovação. Aplicaremos apenas os reajustes previstos validamente no contrato ou as novas condições aceitas por você.

## 5. Atrasos, interrupções e bloqueios
Se um pagamento falhar, avisaremos sobre a pendência, como regularizá-la e o prazo antes de eventual restrição aos recursos pagos. Com a assinatura vencida, você continua podendo ver seus dados e exportar os lançamentos. Você pode contestar a cobrança pelo atendimento. Não envie senhas nem dados completos do cartão.
Quando houver indícios concretos de fraude, invasão ou uso que coloque outras pessoas em risco, poderemos bloquear preventivamente a sessão ou a função afetada. A medida será proporcional ao risco. Em situação urgente, poderemos agir antes de avisar.
Você pode pedir revisão pelo atendimento, mesmo sem entrar no aplicativo. Informaremos o motivo, os passos para regularização e o resultado da análise, respeitados os limites legais e de segurança. Retiraremos a restrição assim que o motivo deixar de existir. Violações graves ou repetidas podem levar ao encerramento, com justificativa e possibilidade de contestação.
Manutenções ou falhas podem afetar o serviço. Avisaremos sobre interrupções programadas relevantes com antecedência sempre que possível. Em caso de falha, trabalharemos para restabelecer o serviço e informaremos como acompanhar a solução.

## 6. Cancelamento, reembolso e dados
Para interromper futuras renovações, solicite o cancelamento da assinatura. Deixar de usar o aplicativo não cancela a cobrança. Antes de confirmar, confira a data final de acesso e o tratamento dos valores já pagos. A [Política de Reembolso e Cancelamento](/reembolso) explica o direito de arrependimento, as contestações e as devoluções.
Encerrar o plano e pedir a exclusão dos dados são ações diferentes. Antes de encerrar a conta, você pode solicitar uma cópia dos dados a que tem direito. Se houver plano ativo, informaremos como o encerramento afeta a renovação e as cobranças. A [Política de Privacidade](/privacidade) explica quais registros precisam ser mantidos e por quê.

## 7. Responsabilidades e solução de problemas
Você deve fornecer informações corretas e respeitar as permissões da conta. Cabe ao Teu Sócio prestar o serviço ofertado, proteger os dados e corrigir falhas sob sua responsabilidade. Ao investigar um erro, consideraremos a origem dos dados, o funcionamento do aplicativo e os registros disponíveis.
Uma falha de fornecedor, um ataque cibernético ou o uso de uma sugestão automática não exclui, por si só, a responsabilidade do Teu Sócio. A responsabilidade por prejuízos será apurada conforme os fatos e a legislação aplicável. Permanecem garantidos os direitos à reparação e ao reembolso quando cabíveis.

## 8. Mudanças e canais de solução
Avisaremos sobre mudanças relevantes com antecedência, indicando o que muda e a partir de quando. Preservaremos as condições já contratadas e solicitaremos novo aceite quando necessário. Você pode salvar uma cópia da versão vigente nesta página e pedir versões anteriores pelo atendimento.
Aplicam-se as leis brasileiras. Você pode procurar o atendimento, os órgãos de defesa do consumidor ou o Judiciário. O atendimento prévio não é condição para exercer seus direitos. Fica preservado o foro do seu domicílio quando a legislação de consumo assim assegurar.
`

const reembolso = `
## 1. Como solicitar o cancelamento ou reembolso
Acesse {{gerenciarAssinatura}} ou use {{canalAssinatura}}, inclusive se não conseguir entrar na conta. Informe o e-mail cadastrado e diga se quer interromper a renovação, pedir reembolso ou contestar um pagamento. Se disponíveis, indique a data e o valor da cobrança. Não envie senhas, códigos de verificação ou o número completo do cartão.
Confirmaremos o recebimento do pedido imediatamente pelo mesmo canal. Nas relações de consumo, enviaremos uma resposta em até cinco dias, conforme o [Decreto nº 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm). Esse prazo de atendimento não adia a devolução imediata prevista em lei.

## 2. Desistência da contratação online
Se você contratou a assinatura online como consumidor, pode desistir em até 7 dias corridos, contados da assinatura do contrato ou do recebimento do serviço, conforme o caso. Você pode usar a mesma ferramenta em que contratou o plano, sem precisar justificar a decisão ou pagar multa.
Nesse caso, encerraremos a assinatura e os contratos acessórios sem custo e devolveremos imediatamente o valor integral pago, com atualização monetária. Se você pagou com cartão, avisaremos a administradora de imediato para impedir o lançamento ou solicitar o estorno. A data em que o crédito aparecerá na fatura depende do processamento da administradora. Para os demais meios, informaremos o procedimento aplicável e como acompanhar a devolução.

## 3. Cancelamento após o prazo de arrependimento
Você pode desativar a renovação antes da próxima cobrança de um novo período. A confirmação indicará a data de encerramento do acesso e se há valor a devolver. Regras de cada plano: {{regrasPlanos}}.
Se o plano anual for parcelado, interromper a renovação evita um novo ano de assinatura. As parcelas podem se referir ao período já contratado. Informaremos quais valores permanecem devidos e quais serão cancelados ou restituídos, conforme a oferta e os direitos previstos em lei.
Cancelar a assinatura não exige apagar sua conta nem abrir mão dos seus dados. Consulte a [Política de Privacidade](/privacidade) para solicitar cópia ou exclusão.

## 4. Cobrança indevida ou falha no serviço
**Cobrança duplicada, desconhecida ou após o cancelamento.** Avise-nos por {{canalAssinatura}}. Verificaremos a cobrança e corrigiremos eventuais erros. Se o consumidor pagou um valor indevido, devolveremos em dobro o que foi pago em excesso, com correção monetária e juros legais, salvo em caso de engano justificável, quando devolveremos o valor pago a mais.
**Falha no serviço.** Se o serviço for inadequado, perder valor por uma falha ou divergir da oferta, o consumidor poderá escolher entre a correção sem custo, quando cabível, o abatimento proporcional do preço ou a devolução imediata do valor pago, com atualização monetária.
O prazo de sete dias para desistência não limita os direitos relativos a cobranças indevidas ou falhas no serviço. Consulte os [arts. 20, 35, 42 e 49 do CDC](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm).
`

export const documentos = [
  {
    rota: '/privacidade', curto: 'Privacidade', titulo: 'Política de Privacidade', versao: '1.0', texto: privacidade,
    abertura: 'Esta política explica quais dados o Teu Sócio usa para organizar suas finanças, como os protege e como você pode exercer seus direitos.',
    atalhos: [['Avisar de um acesso indevido', '#10-1-vazamentos-de-dados-e-ataques-ciberneticos'], ['Pedir cópia ou exclusão de dados', '#11-seus-direitos'], ['Cancelar a assinatura', '/reembolso']],
  },
  {
    rota: '/cookies', curto: 'Cookies', titulo: 'Política de Cookies', versao: '1.0', texto: cookies,
    abertura: 'O Teu Sócio guarda no seu aparelho somente o necessário para manter sua sessão, proteger sua conta e lembrar seus ajustes.',
  },
  {
    rota: '/termos-de-uso', curto: 'Termos de uso', titulo: 'Termos de Uso e Assinatura', versao: '1.0', texto: termos,
    abertura: 'Estes Termos regulam o uso do Teu Sócio, oferecido por {{razaoSocial}}, CNPJ {{cnpj}}, com sede em {{endereco}}. Para obter suporte, contestar uma medida ou cancelar a assinatura, use {{canalAssinatura}}.',
    aberturaProvisoria: 'Estes Termos mostram as regras previstas para o uso e a assinatura do Teu Sócio. Os planos ainda não estão à venda.',
  },
  {
    rota: '/reembolso', curto: 'Reembolso', titulo: 'Política de Reembolso e Cancelamento', versao: '1.0', texto: reembolso,
    abertura: 'Esta política se aplica aos planos pessoais e empresariais do Teu Sócio, operado por {{razaoSocial}}, CNPJ {{cnpj}}. O Código de Defesa do Consumidor (CDC) se aplica quando houver relação de consumo. As condições do plano complementam os direitos previstos em lei.',
    aberturaProvisoria: 'Esta política mostra as regras previstas para os planos pessoais e empresariais do Teu Sócio, que ainda não estão à venda. O Código de Defesa do Consumidor (CDC) se aplica quando houver relação de consumo. As condições do plano complementam os direitos previstos em lei.',
  },
]
