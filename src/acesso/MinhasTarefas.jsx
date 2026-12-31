// Tela do funcionário: só as tarefas passadas para o e-mail da conta dele. Não abre nada da empresa.
import { useEffect, useState } from 'react'
import { PiArrowClockwise, PiCaretLeft, PiCheckCircleFill } from 'react-icons/pi'
import { cliente as conexao } from '../auth'
import { listarTarefas, prioridades, situacoes } from '../components/painel/regras/tarefasEquipe'
import { iso } from '../components/painel/regras/dados'
import { esquecerPedido, lerPedido } from './tarefaPedida'
import '../components/acesso/LoginSocial.css'
import '../components/acesso/CriaçãoConta.css'
import './Portal.css'
import './MinhasTarefas.css'

const prazo = t => new Date(t.data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'long' }) + (t.hora ? ', até as ' + t.hora : '')
const chaveDe = t => t.ambiente + '.' + t.id
async function chamar(nome, dados) {
  const { data, error } = await (await conexao).rpc(nome, dados)
  if (error) throw error
  return data
}
const servidor = {
  ler: () => chamar('minhas_tarefas'),
  mudar: (t, situacao) => chamar('atualizar_minha_tarefa', { p_ambiente: t.ambiente, p_tarefa: t.id, p_situacao: situacao }),
}

export function MinhasTarefas({ usuario, sair, fonte = servidor }) {
  const [tarefas, setTarefas] = useState(null)
  const [aberta, setAberta] = useState(() => { const p = lerPedido(window.location.hash); return p && chaveDe(p) })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [vez, setVez] = useState(0)
  const [hoje] = useState(() => iso(new Date()))
  useEffect(() => {
    let ativo = true
    esquecerPedido()
    fonte.ler().then(l => { if (ativo) { setTarefas(l); setErro('') } }, () => { if (ativo) setErro('Não foi possível carregar suas tarefas. Confira a internet e tente de novo.') })
    return () => { ativo = false }
  }, [fonte, vez])

  const lista = tarefas ? [...listarTarefas(tarefas, hoje), ...listarTarefas(tarefas, hoje, { feitas: true })] : []
  const tarefa = lista.find(t => chaveDe(t) === aberta)
  const ver = chave => { setAberta(chave); setErro(''); window.history.replaceState(null, '', '/tarefa'); window.scrollTo(0, 0) }
  async function mudar(situacao) {
    setSalvando(true)
    setErro('')
    try {
      await fonte.mudar(tarefa, situacao)
      setTarefas(l => l.map(t => chaveDe(t) === aberta ? { ...t, situacao } : t))
    } catch { setErro('Não foi possível salvar. A tarefa pode ter mudado. Volte e atualize a lista.') }
    setSalvando(false)
  }

  return <main className="tela-sessao"><section className="painel-sessao portal mt">
    {tarefa ? <>
      <button type="button" className="mt-voltar" onClick={() => ver(null)}><PiCaretLeft aria-hidden="true" />Minhas tarefas</button>
      <small>{tarefa.empresa}</small>
      <h1>{tarefa.titulo}</h1>
      <dl><div><dt>Prazo</dt><dd data-atraso={tarefa.atrasada || undefined}>{prazo(tarefa)}{tarefa.atrasada && ' (atrasada)'}</dd></div>
        <div><dt>Prioridade</dt><dd>{prioridades[tarefa.prioridade]}</dd></div><div><dt>Situação</dt><dd>{situacoes[tarefa.situacao]}</dd></div></dl>
      {tarefa.detalhes && <p className="mt-detalhes">{tarefa.detalhes}</p>}
      {erro && <p className="erro-acesso" role="alert">{erro}</p>}
      {tarefa.pode && <div className="mt-acoes" role="group" aria-label="Mudar situação">
        {tarefa.situacao === 'a_fazer' && <button type="button" className="mt-segundo" disabled={salvando} onClick={() => mudar('fazendo')}>Comecei</button>}
        {tarefa.situacao === 'concluida' ? <button type="button" className="mt-segundo" disabled={salvando} onClick={() => mudar('fazendo')}>Reabrir</button>
          : <button type="button" className="acao-conta" disabled={salvando} onClick={() => mudar('concluida')}>{salvando ? 'Salvando…' : 'Concluir tarefa'}</button>}</div>}
    </> : <>
      <img className="portal-logo" src="/img/mascote.webp" alt="Teu Sócio" />
      <h1>Minhas tarefas</h1>
      {erro && <p className="erro-acesso" role="alert">{erro}</p>}
      {!tarefas && !erro && <p role="status">Buscando suas tarefas…</p>}
      {tarefas && aberta && <p>Esta tarefa não está nesta conta. Ela pode ter sido concluída, retirada ou enviada para outro e-mail.</p>}
      {tarefas && !lista.length && <p>Nenhuma tarefa para {usuario.email}. Se você recebeu um e-mail de tarefa, entre com o mesmo endereço em que ele chegou.</p>}
      <div className="mt-lista">{lista.map(t => <button type="button" key={chaveDe(t)} data-feita={t.situacao === 'concluida' || undefined} onClick={() => ver(chaveDe(t))}>
        <span><b>{t.titulo}</b><small>{t.empresa} · {prazo(t)}</small></span>
        <em data-atraso={t.atrasada || undefined}>{t.situacao === 'concluida' && <PiCheckCircleFill aria-hidden="true" />}{t.atrasada ? 'Atrasada' : t.prioridade === 'urgente' && t.situacao !== 'concluida' ? 'Urgente' : situacoes[t.situacao]}</em></button>)}</div>
      <button type="button" className="portal-link mt-atualizar" onClick={() => { ver(null); setVez(vez + 1) }}><PiArrowClockwise aria-hidden="true" />Atualizar</button>
      <a className="portal-link" href="/">Abrir minha conta do Teu Sócio</a>
    </>}
    <button type="button" className="portal-sair" onClick={sair}>Sair da conta</button>
  </section></main>
}
