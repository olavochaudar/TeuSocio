// Escolha da conta que envia os e-mails da empresa. Cada opção mostra o que é preciso ter antes de conectar.
import { useState } from 'react'
import { PiArrowSquareOut, PiCheckCircleFill } from 'react-icons/pi'
import { SiGmail, SiResend } from 'react-icons/si'
import { Janela } from '../Campos'
import { erroDe } from '../regras/tarefasEquipe'

const Fora = ({ href, children }) => <a className="fin-link" href={href} target="_blank" rel="noopener noreferrer">{children}<PiArrowSquareOut aria-hidden="true" /></a>
export const contas = {
  resend: { nome: 'Resend', Logo: SiResend, cor: '#000000', para: 'Envia do domínio da empresa e confirma a entrega.' },
  google: { nome: 'Gmail', Logo: SiGmail, cor: '#ea4335', para: 'Envia da sua conta Google, sem mexer em domínio.' },
}
export function LogoConta({ id }) {
  const { Logo, cor } = contas[id]
  return <span className="em-logo" aria-hidden="true"><Logo color={cor} /></span>
}

export function ContaEmail({ correio, fechar }) {
  const [conta, setConta] = useState(correio.conexao?.provedor || '')
  const [trocar, setTrocar] = useState(false)
  const [erro, setErro] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const { conexao, ocupado } = correio
  const ligada = conexao && !trocar
  const google = conta === 'google'

  async function salvar(e) {
    e.preventDefault()
    if (!conta || ocupado) return
    if (!correio.existe) return setErro('Esta é uma demonstração: aqui nenhuma conta é conectada. No app, este botão faz a ligação.')
    const f = Object.fromEntries(new FormData(e.currentTarget))
    setErro('')
    const r = await (google ? correio.conectarGoogle() : correio.conectarResend({ chave: f.chave.trim(), remetente: f.remetente.trim(), retorno: f.retorno.trim() }))
    if (r.erro) return setErro(erroDe(r.erro))
    if (!r.saindo) { setTrocar(false); correio.setAviso('conectado'); fechar() }
  }
  async function desligar() {
    const r = await correio.desconectar()
    if (r.erro) return setErro(erroDe(r.erro))
    correio.setAviso('')
    fechar()
  }

  if (ligada) return <Janela fechar={fechar} titulo="E-mail da empresa" erro={erro}>
    <div className="em-conta-ligada"><LogoConta id={conexao.provedor} /><span><b>{contas[conexao.provedor].nome}</b><small>{conexao.remetente}</small></span></div>
    {conexao.erro ? <p role="alert">{erroDe(conexao.erro)}</p> : <p>Os e-mails das tarefas saem deste endereço. {conexao.confirma ? 'A entrega é confirmada pelo Resend.' : conexao.provedor === 'google' ? 'O Gmail não confirma a entrega. Se um e-mail voltar, o aviso chega na sua caixa de entrada.' : 'A confirmação de entrega não está ligada. Para ligar, conecte de novo com o código do Resend.'}</p>}
    <button type="button" className="fin-btn" onClick={() => setTrocar(true)}>{conexao.erro ? 'Conectar de novo' : 'Trocar conta'}</button>
    {confirmar ? <div className="em-confirmar"><p>Desconectar? Os avisos na fila são cancelados e a chave guardada é apagada.</p><button type="button" className="fin-btn fin-perigo" disabled={!!ocupado} onClick={desligar}>Desconectar</button></div>
      : <button type="button" className="fin-link cp-excluir" onClick={() => setConfirmar(true)}>Desconectar</button>}
  </Janela>

  return <Janela fechar={fechar} titulo="Conectar e-mail" erro={erro} salvar={salvar} acao={!conta ? undefined : ocupado ? 'Conectando…' : google ? 'Continuar com o Google' : 'Conectar o Resend'}>
    <p>O Teu Sócio não vende envio de e-mail. <b>Você precisa ter uma conta e um plano na plataforma que escolher</b>, grátis ou pago.</p>
    <fieldset className="em-contas"><legend>Qual você vai usar?</legend>{Object.entries(contas).map(([id, c]) => <label key={id}>
      <input type="radio" name="conta" value={id} checked={conta === id} onChange={() => { setConta(id); setErro('') }} />
      <LogoConta id={id} /><span><b>{c.nome}</b><small>{c.para}</small></span><PiCheckCircleFill aria-hidden="true" /></label>)}</fieldset>

    {conta === 'resend' && <>
      <div className="em-precisa"><b>O que você precisa ter</b><ul>
        <li>Conta no Resend. O plano grátis envia até 100 e-mails por dia e 3.000 por mês. Acima disso, há planos pagos.</li>
        <li>Domínio próprio, como suaempresa.com.br, verificado no Resend com SPF e DKIM, e um registro DMARC.</li></ul>
        <div><Fora href="https://resend.com/signup">Criar conta</Fora><Fora href="https://resend.com/pricing">Ver planos</Fora><Fora href="https://resend.com/domains">Verificar domínio</Fora></div></div>
      <label>E-mail que envia<input name="remetente" type="email" required maxLength={254} autoComplete="off" placeholder="tarefas@suaempresa.com.br" /></label>
      <label>Chave do Resend<input name="chave" type="password" required maxLength={200} autoComplete="off" spellCheck={false} placeholder="re_..." /><small>No Resend, abra API Keys e crie uma com a permissão Sending access. Ela é guardada cifrada e não aparece de novo.</small></label>
      <details><summary>Confirmar a entrega (opcional)</summary>
        <p>No Resend, abra Webhooks, cadastre o endereço abaixo com os eventos delivered, bounced, complained, failed e suppressed, e cole aqui o código que começa com whsec_.</p>
        <code className="em-endereco">{correio.retorno || 'O endereço aparece aqui quando você usa sua conta.'}</code>
        <label>Código de confirmação<input name="retorno" type="password" maxLength={200} autoComplete="off" spellCheck={false} placeholder="whsec_..." /></label></details>
      <p>Ao conectar, um e-mail de teste vai para um endereço do próprio Resend. Ninguém da equipe recebe.</p>
    </>}
    {google && <>
      <div className="em-precisa"><b>O que você precisa ter</b><ul>
        <li>Uma conta Google. O Gmail comum é grátis, e o Google limita os envios a cerca de 500 por dia.</li>
        <li>Para enviar com o nome da empresa, como voce@suaempresa.com.br, é preciso um plano pago do Google Workspace.</li></ul>
        <div><Fora href="https://accounts.google.com/signup">Criar conta</Fora><Fora href="https://workspace.google.com/pricing">Ver planos do Workspace</Fora></div></div>
      <p>Você escolhe a conta na tela do Google e autoriza só o envio. O Teu Sócio não lê seus e-mails nem vê sua senha.</p>
    </>}
  </Janela>
}
