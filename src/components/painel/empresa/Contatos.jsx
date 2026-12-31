import { useState } from 'react'
import { PiCaretRight, PiPlus, PiWarningCircle } from 'react-icons/pi'
import { Selo } from '../Icones'
import { Resumo } from '../Resumo'
import { curta } from '../regras/dados'
import { aPagar, aReceber, deFornecedor, porContato } from '../regras/empresa'
import { DIAS_PARADO, filtros, ordens, organizar, serve, somarDias } from '../regras/contatos'
import { plural } from '../regras/texto'
import { EmAberto } from './EmAberto'
import { Ficha } from './Ficha'
import { Topo, Vazio } from './Pecas'
import { textos } from './textosContatos'

export function Contatos(props) {
  const { area, empresa, itens, hoje, oculto, setOculto, dinheiro, registrar, setJanela } = props
  const t = textos[area]
  const deCliente = area === 'clientes'
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [ordem, setOrdem] = useState('nome')
  const [abertoId, setAberto] = useState(null)
  const lista = empresa.contatos.filter(c => c.tipo === t.tipo)
  const fichas = porContato(empresa, itens, hoje)
  // O prazo combinado já preenche o vencimento.
  const lancar = contatoId => {
    const prazo = lista.find(c => c.id === contatoId)?.prazo
    const data = prazo ? { data: somarDias(hoje, prazo) } : {}
    return deCliente ? setJanela({ tipo: 'receber', contatoId, ...data }) : registrar('conta', { contatoId, ...data })
  }
  const aberto = lista.find(c => c.id === abertoId)
  if (aberto) return <Ficha {...props} contato={aberto} ficha={fichas.get(aberto.id)} textos={t} lancar={lancar} voltar={() => { setAberto(null); window.scrollTo(0, 0) }} />

  const abertos = deCliente ? aReceber(empresa, itens, hoje).filter(r => !r.recebida) : deFornecedor(aPagar(itens, hoje), empresa, itens)
  const total = l => l.reduce((s, i) => s + i.valor, 0)
  const atrasados = abertos.filter(a => a.atrasada)
  const quantos = Object.fromEntries(Object.keys(filtros).map(id => [id, lista.filter(c => serve(c, fichas.get(c.id), id, hoje)).length]))
  // Se o filtro escolhido esvaziou (tudo pago, por exemplo), a lista volta para todos.
  const atual = quantos[filtro] ? filtro : 'todos'
  const vistos = organizar(lista, fichas, { busca, filtro: atual, ordem, hoje })
  const opcoes = Object.entries(filtros).filter(([id]) => id === 'todos' || quantos[id])
  return <>
    <Topo titulo={t.titulo} acao={[t.novo, <PiPlus key="i" />, () => setJanela({ tipo: t.tipo })]} {...{ oculto, setOculto }} />
    {(lista.length > 0 || abertos.length > 0) && <Resumo dados={[[t.aberto, dinheiro(total(abertos))], ['Em atraso', dinheiro(total(atrasados)), atrasados.length > 0 && 'atraso'], ['Cadastrados', String(lista.length)]]} />}
    {!lista.length && <div className="fin-card fin-comeco"><h2>Nenhum {t.tipo} ainda</h2><Vazio>{t.vazio}</Vazio>
      <button type="button" className="fin-btn" onClick={() => setJanela({ tipo: t.tipo })}><PiPlus />{t.novo}</button></div>}
    {lista.length > 0 && <section className="fin-card em-bloco em-agenda" aria-label={t.titulo + ' cadastrados'}>
      <div className="em-procurar">
        <input type="search" placeholder={deCliente ? 'Buscar por nome, telefone ou anotação' : 'Buscar por nome, produto ou telefone'} aria-label={'Buscar ' + t.tipo} value={busca} onChange={e => setBusca(e.target.value)} />
        <select aria-label="Ordem da lista" value={ordem} onChange={e => setOrdem(e.target.value)}>{Object.entries(ordens).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select>
      </div>
      {opcoes.length > 1 && <div className="em-tarefas-filtro"><div role="group" aria-label="Filtrar">{opcoes.map(([id, nome]) => <button type="button" key={id} aria-pressed={atual === id} onClick={() => setFiltro(id)}>{nome} {quantos[id]}</button>)}</div></div>}
      {atual === 'parados' && <p>Sem movimento há mais de {DIAS_PARADO} dias.</p>}
      <p className="em-conta" role="status">{busca && (vistos.length ? plural(vistos.length, 'encontrado', 'encontrados') : 'Nenhum ' + t.tipo + ' encontrado.')}</p>
      {vistos.map(c => {
        const f = fichas.get(c.id)
        return <button type="button" className="em-linha em-pessoa" key={c.id} onClick={() => setAberto(c.id)}>
          <Selo icone={t.icone} tom={t.tom} />
          <span><b>{c.nome}</b><small>{[c.oferece || c.falar || c.nota, f.ultima ? 'último em ' + curta(f.ultima) : 'sem movimento'].filter(Boolean).join(' · ')}</small></span>
          <span className="em-pessoa-valor"><strong>{dinheiro(f.total)}</strong><small data-atraso={f.atrasado > 0 || undefined}>{f.atrasado ? <><PiWarningCircle aria-hidden="true" />{dinheiro(f.atrasado)} em atraso</> : f.aberto ? dinheiro(f.aberto) + ' em aberto' : t.total.toLowerCase()}</small></span>
          <PiCaretRight aria-hidden="true" />
        </button>
      })}
    </section>}
    <EmAberto {...props} soFornecedores={!deCliente} />
  </>
}
