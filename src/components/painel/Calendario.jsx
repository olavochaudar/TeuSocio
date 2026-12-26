import { useMemo } from 'react'
import { PiArrowDownLeft, PiArrowUpRight, PiCaretLeft, PiCaretRight, PiFlag, PiReceipt } from 'react-icons/pi'
import { curta, deslocar } from './regras/dados'
import { moeda } from './regras/financas'
import './estilos/Calendario.css'

const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

// Força da cor: 1 a 3, comparando com o dia de maior movimento do mês.
const forca = (valor, maior) => Math.max(1, Math.ceil(Math.abs(valor) / maior * 3))

export function Calendario({ mes, hoje, dia, selecionar, itens, agenda, tarefas, resumo: r, oculto }) {
  const inicio = new Date(mes + '-01T12:00')
  const total = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate()
  const titulo = inicio.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  const reais = v => oculto ? '••••' : moeda(v)
  const { dias, maior } = useMemo(() => {
    const dias = new Map()
    const em = data => dias.get(data) || dias.set(data, { saldo: 0, movimentos: 0, contas: 0, tarefas: 0 }).get(data)
    for (const i of itens) {
      if (!['entrada', 'saida'].includes(i.tipo) || !i.data.startsWith(mes)) continue
      const d = em(i.data)
      d.movimentos++
      d.saldo += i.tipo === 'entrada' ? i.valor : -i.valor
    }
    for (const c of agenda) if (c.data.startsWith(mes)) em(c.data).contas++
    for (const t of tarefas) if (!t.feita && t.data.startsWith(mes)) em(t.data).tarefas++
    return { dias, maior: Math.max(1, ...[...dias.values()].map(d => Math.abs(d.saldo))) }
  }, [itens, agenda, tarefas, mes])

  return <section className="cs">
    <div className="cs-mes">
      <button aria-label="Mês anterior" onClick={() => selecionar(deslocar(mes, -1) + '-01')}><PiCaretLeft /></button>
      <h2>{titulo}</h2>
      <button aria-label="Próximo mês" onClick={() => selecionar(deslocar(mes, 1) + '-01')}><PiCaretRight /></button>
      <button className="cs-hoje" onClick={() => selecionar(hoje)}>Hoje</button>
    </div>
    <dl className="cs-resumo">
      <div><dt><PiArrowDownLeft /> Entrou</dt><dd>{reais(r.entradas)}</dd></div>
      <div><dt><PiArrowUpRight /> Saiu</dt><dd>{reais(r.saidas)}</dd></div>
      <div><dt><PiReceipt /> A pagar</dt><dd>{reais(r.pendente)}</dd></div>
      <div><dt><PiFlag /> Fecha o mês com</dt><dd>{reais(r.saldo - r.pendente)}</dd></div>
    </dl>
    <div className="cs-dias">
      {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(s => <small key={s} aria-hidden="true">{s}</small>)}
      {Array.from({ length: total }, (_, i) => {
        const data = mes + '-' + String(i + 1).padStart(2, '0')
        const d = dias.get(data)
        const tom = d?.movimentos ? d.saldo >= 0 ? 'mais' : 'menos' : d?.contas ? 'pagar' : undefined
        const partes = [curta(data), d?.movimentos && 'saldo do dia ' + reais(d.saldo), d?.contas && d.contas + ' a pagar', d?.tarefas && d.tarefas + ' tarefa(s)']
        return <button key={data} data-tom={tom} data-forca={d?.movimentos ? forca(d.saldo, maior) : undefined}
          aria-label={partes.filter(Boolean).join(', ')} aria-pressed={dia === data} aria-current={data === hoje ? 'date' : undefined}
          style={i ? undefined : { gridColumnStart: inicio.getDay() + 1 }} onClick={() => selecionar(data)}>
          <b>{i + 1}</b>
          {d?.movimentos > 0 && !oculto && <span>{d.saldo > 0 ? '+' : d.saldo < 0 ? '−' : ''}{compacto.format(Math.abs(d.saldo) / 100).replace(/\s/, '')}</span>}
          {(d?.contas > 0 || d?.tarefas > 0) && <em>{d.contas > 0 && <i className="cs-conta" />}{d.tarefas > 0 && <i />}</em>}
        </button>
      })}
    </div>
    <div className="cs-legenda" aria-hidden="true"><span data-tom="mais">Entrou mais</span><span data-tom="menos">Saiu mais</span><span data-tom="pagar">Conta a pagar</span><span data-tom="tarefa">Tarefa</span></div>
    <p>“Fecha o mês com” soma as entradas, tira as saídas e o que ainda falta pagar neste mês.</p>
  </section>
}
