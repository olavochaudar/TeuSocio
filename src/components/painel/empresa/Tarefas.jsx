// O chefe passa a tarefa; a pessoa recebe por e-mail e, se tiver acesso, abre no app.
import { useState } from 'react'
import { PiArrowUUpLeft, PiCheck, PiCheckCircle, PiEnvelopeSimple, PiPaperPlaneTilt, PiPencilSimple, PiPlus, PiUserFill, PiWarningCircle } from 'react-icons/pi'
import { Selo } from '../Icones'
import { Resumo } from '../Resumo'
import { curta } from '../regras/dados'
import { erroDe, estaFeita, listarTarefas, situacoes, situacoesDeAviso, tiposDeAviso } from '../regras/tarefasEquipe'
import { contas, LogoConta } from './ContaEmail'
import { Nota, Topo, Vazio } from './Pecas'

const quando = iso => new Date(iso).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const abas = [['abertas', 'Em aberto'], ['feitas', 'Concluídas'], ['avisos', 'E-mails enviados']]

function Situacao({ aviso }) {
  const [texto, tom] = situacoesDeAviso[aviso.situacao]
  const Icone = tom === 'ruim' ? PiWarningCircle : tom === 'bom' ? PiCheckCircle : PiEnvelopeSimple
  return <span className="em-situacao" data-tom={tom}><Icone aria-hidden="true" />{texto}</span>
}

export function Tarefas({ empresa, hoje, setJanela, salvarEmpresa, navegar, correio }) {
  const { equipe, tarefas } = empresa
  const [aba, setAba] = useState('abertas')
  const [pessoaId, setPessoa] = useState('')
  const [erro, setErro] = useState('')
  const feitas = aba === 'feitas'
  const lista = listarTarefas(tarefas, hoje, { pessoaId, feitas })
  const abertas = listarTarefas(tarefas, hoje)
  const atrasadas = abertas.filter(t => t.atrasada).length
  const pessoa = equipe.find(p => p.id === pessoaId)
  const avisos = correio.avisos.filter(a => !pessoa || (a.para && a.para === pessoa.email))
  const nova = () => setJanela({ tipo: 'tarefa', pessoaId })
  const abrirConta = () => setJanela({ tipo: 'conta-email' })
  const marcar = t => setErro(salvarEmpresa({ ...empresa, tarefas: tarefas.map(i => i.id === t.id ? { ...i, situacao: estaFeita(i) ? 'a_fazer' : 'concluida' } : i) }, undefined, estaFeita(t) ? 'Tarefa reaberta.' : 'Tarefa concluída.') || '')
  async function reenviar(t) {
    setErro('')
    const r = await correio.reenviar(t.id, empresa)
    if (r.erro) setErro(erroDe(r.erro))
  }
  const { conexao } = correio
  const problema = conexao?.erro
  return <>
    <Topo titulo="Tarefas da equipe" acao={equipe.length > 0 && ['Nova tarefa', <PiPlus key="i" />, nova]} />
    {tarefas.length > 0 && <Resumo dados={[['Em aberto', String(abertas.length)], ['Atrasadas', String(atrasadas), atrasadas > 0 && 'atraso'], ['Concluídas', String(tarefas.length - abertas.length)]]} />}

    {correio.aviso && <Nota alerta={correio.aviso !== 'conectado'}>{correio.aviso === 'conectado' ? 'Conta de e-mail conectada. As próximas tarefas já avisam sozinhas.' : erroDe(correio.aviso)}</Nota>}
    <section className="fin-card em-correio" data-erro={problema ? true : undefined}>
      {conexao ? <LogoConta id={conexao.provedor} /> : <span className="em-logos"><LogoConta id="resend" /><LogoConta id="google" /></span>}
      <div><h2>{problema ? 'O envio parou' : conexao ? 'E-mail ligado pelo ' + contas[conexao.provedor].nome : 'Conecte o e-mail da empresa'}</h2>
        <p>{problema ? erroDe(problema) : conexao ? conexao.remetente : 'Para a tarefa chegar por e-mail, você precisa de uma conta e um plano no Resend ou no Google.'}</p>{correio.ficticio && <p>Simulação: nenhum e-mail sai daqui.</p>}</div>
      <button type="button" className={conexao && !problema ? 'fin-link' : 'fin-btn'} onClick={abrirConta}>{problema ? 'Resolver' : conexao ? 'Gerenciar' : 'Conectar'}</button>
    </section>

    {!equipe.length ? <div className="fin-card fin-comeco"><h2>Primeiro, cadastre sua equipe</h2><Vazio>Com a pessoa e o e-mail dela cadastrados, você passa a tarefa aqui e ela recebe por e-mail.</Vazio>
      <button type="button" className="fin-btn" onClick={() => navegar('equipe')}>Ir para Funcionários</button></div>
      : !tarefas.length && <div className="fin-card fin-comeco"><h2>Passe a primeira tarefa</h2><Vazio>Escolha a pessoa, diga o que fazer e até quando.</Vazio>
        <button type="button" className="fin-btn" onClick={nova}><PiPlus />Nova tarefa</button></div>}
    {(tarefas.length > 0 || correio.avisos.length > 0) && <div className="em-tarefas-filtro">
      <div role="group" aria-label="O que mostrar">{abas.map(([id, nome]) => <button type="button" key={id} aria-pressed={aba === id} onClick={() => setAba(id)}>{nome}</button>)}</div>
      {equipe.length > 1 && <select aria-label="Pessoa" value={pessoaId} onChange={e => setPessoa(e.target.value)}><option value="">Toda a equipe</option>{equipe.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>}
    </div>}
    {(erro || correio.erro) && <p role="alert">{erro || correio.erro}</p>}

    {aba === 'avisos' ? avisos.length ? <section className="fin-card"><ul className="em-avisos">{avisos.map(a => <li key={a.id}>
      <span><b>{a.titulo}</b><small>{tiposDeAviso[a.tipo]} · {a.pessoa}{a.para && ' · ' + a.para}</small>{a.erro && <small className="em-motivo">{erroDe(a.erro)}</small>}</span>
      <span><Situacao aviso={a} /><small>{quando(a.em)}</small></span></li>)}</ul></section> : <Vazio>Nenhum e-mail enviado ainda.</Vazio> : <>
      {tarefas.length > 0 && !lista.length && <Vazio>{feitas ? 'Nenhuma tarefa concluída ainda.' : 'Nenhuma tarefa em aberto.'}</Vazio>}
      <div className="rg-grade">{lista.map(t => {
        const p = equipe.find(i => i.id === t.pessoaId)
        const ultimo = correio.avisos.find(a => a.tarefaId === t.id && a.situacao !== 'cancelado')
        const esperando = ['fila', 'enviando'].includes(ultimo?.situacao)
        return <article className="fin-card rg-card em-tarefa" key={t.id} data-tom={feitas ? 'pago' : t.atrasada ? 'atraso' : t.prioridade === 'urgente' ? 'perto' : 'longe'}>
          <div className="rg-topo"><Selo icone={PiUserFill} tom="azul" /><div><h2>{t.titulo}</h2><small>{p ? p.nome : 'Sem responsável'} · {situacoes[t.situacao]}</small></div>
            <div className="fin-acoes"><button type="button" aria-label={'Editar ' + t.titulo} onClick={() => setJanela({ tipo: 'tarefa', item: tarefas.find(i => i.id === t.id) })}><PiPencilSimple /></button></div></div>
          {t.detalhes && <p className="em-detalhe">{t.detalhes}</p>}
          <span className="rg-prazo">{[t.atrasada ? 'Atrasada, era até ' + curta(t.data) : 'Até ' + curta(t.data), t.hora].filter(Boolean).join(' às ')}{!feitas && t.prioridade === 'urgente' && ' · Urgente'}{!feitas && t.prioridade === 'baixa' && ' · Prioridade baixa'}</span>
          {!feitas && <p className="em-envio" role="status">{correio.ocupado === t.id ? 'Enviando e-mail…' : ultimo ? <><Situacao aviso={ultimo} /><span>{ultimo.erro ? erroDe(ultimo.erro) : quando(ultimo.em)}</span></>
            : <><PiEnvelopeSimple aria-hidden="true" />{!t.avisar ? 'E-mails desligados nesta tarefa' : p && !p.email ? 'Sem e-mail cadastrado' : 'Ainda não avisada por e-mail'}</>}</p>}
          <div className="rg-botoes">
            <button type="button" className="rg-acao" onClick={() => marcar(t)}>{feitas ? <><PiArrowUUpLeft />Reabrir</> : <><PiCheck />Concluir</>}</button>
            {!feitas && p && <div className="em-dupla"><button type="button" className="fin-link" onClick={() => setJanela({ tipo: 'aviso', item: t })}>Ver e-mail</button>
              {correio.ligado && p.email && !esperando && <button type="button" className="fin-link" disabled={!!correio.ocupado} onClick={() => reenviar(t)}><PiPaperPlaneTilt />{ultimo ? 'Reenviar' : 'Enviar'}</button>}</div>}
          </div>
        </article>
      })}</div></>}
    {tarefas.length > 0 && <Nota>Para abrir a tarefa pelo botão do e-mail, a pessoa cria uma conta grátis no Teu Sócio com o mesmo e-mail do cadastro. Ela vê só as tarefas dela, nunca salários nem o caixa.</Nota>}
  </>
}
