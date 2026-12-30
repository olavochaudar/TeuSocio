import { useEffect, useRef, useState } from 'react'
import { PiArrowRight, PiArrowUp, PiCalendarDots, PiCaretDown, PiChartDonut, PiCopy, PiCreditCard, PiNotePencil, PiTrendUp, PiWallet, PiChartBarHorizontal } from 'react-icons/pi'
import { nomeDoMes, responder } from './regras/assistente.js'
import { curta } from './regras/dados.js'
import { calcular } from './regras/motor.js'
import './estilos/Assistente.css'

const perguntas = [
  ['Quanto sobrou?', 'Entradas menos saídas', PiWallet],
  ['Onde mais gastei?', 'Categorias que mais pesaram', PiChartBarHorizontal],
  ['O que vence agora?', 'Próximas contas e parcelas', PiCalendarDots],
  ['Quanto vai sobrar?', 'Depois de pagar o que falta', PiTrendUp],
  ['Como está o orçamento?', 'Gasto em cada limite', PiChartDonut],
  ['Quanto devo no cartão?', 'Faturas em aberto no mês', PiCreditCard],
  ['Há gastos repetidos?', 'Cobranças iguais ou mensais', PiCopy],
]

function Resposta({ pergunta, itens, mes, hoje, mostrar, oculto, ativos, navegar }) {
  const { rotulo, valor, texto, linhas = [], ir } = responder(pergunta, itens, mes, hoje)
  return <div className="as-resposta">
    <img src="/img/socio-avatar.webp" alt="" width="36" height="36" />
    <div className="as-cartao">
      <small>{rotulo}</small>
      {valor !== undefined && <strong>{mostrar(valor)}</strong>}
      {texto && <p>{texto}</p>}
      {linhas.length > 0 && <ul>{linhas.map((l, n) => <li key={n}>
        <span>{l.nome}{l.detalhe && <small>{l.detalhe}</small>}</span>
        <b>{mostrar(l.valor)}{l.de !== undefined && <small>de {mostrar(l.de)}</small>}</b>
        {/* A barra também conta o valor: some junto quando os valores estão ocultos. */}
        {l.parte !== undefined && !oculto && <i data-passou={l.de !== undefined && l.parte > 1 ? '' : undefined} aria-hidden="true"><i style={{ width: Math.min(100, Math.max(0, l.parte * 100)) + '%' }} /></i>}
      </li>)}</ul>}
      {ir && ativos.includes(ir[0]) && <button type="button" className="as-ir" onClick={() => navegar(ir[0])}>{ir[1]}<PiArrowRight aria-hidden="true" /></button>}
    </div>
  </div>
}

function Abertura({ itens, mes, hoje, mostrar }) {
  const r = calcular(itens, mes, hoje)
  const proxima = r.agenda.find(p => !p.atrasada)
  const temMes = r.entradas > 0 || r.saidas > 0
  return <div className="as-abre">
    <img src="/img/socio-avatar.webp" alt="" width="64" height="64" />
    <div>
      <h2>O que você quer saber?</h2>
      <p>{temMes ? <>{nomeDoMes(mes).split(' ')[0]} está com saldo de <b>{mostrar(r.saldo)}</b>.</> : 'Ainda não há entradas nem saídas neste mês.'}
        {proxima && <> O próximo vencimento é {proxima.nome}, em {curta(proxima.data).replace(/\.$/, '')}.</>}</p>
    </div>
  </div>
}

export function Assistente(props) {
  const { mes } = props
  const [conversa, setConversa] = useState([])
  const [todas, setTodas] = useState(false)
  const ultima = useRef(null)
  const campo = useRef(null)
  const feitas = conversa.map(c => c.pergunta)
  // A última resposta acompanha o mês escolhido; as anteriores ficam no mês em que foram feitas.
  const perguntar = pergunta => pergunta && setConversa(c => [...c.map(t => ({ ...t, mes: t.mes ?? mes })), { pergunta }])

  useEffect(() => {
    if (!conversa.length) return
    const suave = !matchMedia('(prefers-reduced-motion:reduce)').matches
    ultima.current?.scrollIntoView({ block: 'start', behavior: suave ? 'smooth' : 'auto' })
  }, [conversa.length])

  const formulario = <form onSubmit={e => {
    e.preventDefault()
    perguntar(e.currentTarget.elements.pergunta.value.trim())
    e.currentTarget.reset()
  }}>
    <input ref={campo} name="pergunta" aria-label="Pergunta sobre suas finanças" placeholder="Pergunte ao Sócio" required maxLength={160} autoComplete="off" enterKeyHint="send" />
    <button type="submit" aria-label="Consultar"><PiArrowUp aria-hidden="true" /></button>
  </form>

  if (!conversa.length) return <section className="as">
    <Abertura {...props} />
    {formulario}
    <div className="as-ideias">
      <h3>Sugestões</h3>
      <div className="as-grade">
        {perguntas.slice(0, todas ? undefined : 4).map(([texto, detalhe, Icone]) => <button type="button" key={texto} onClick={() => perguntar(texto)}>
          <i aria-hidden="true"><Icone /></i><span>{texto}<small>{detalhe}</small></span>
        </button>)}
      </div>
      <button type="button" className="as-mais" aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? 'Ver menos' : 'Ver mais perguntas'}<PiCaretDown aria-hidden="true" /></button>
    </div>
    <p className="as-nota">Respondo com base nos seus registros, sem usar IA.</p>
  </section>

  return <section className="as" data-conversa="">
    <button type="button" className="as-nova" onClick={() => { setConversa([]); setTodas(false) }}><PiNotePencil aria-hidden="true" />Nova conversa</button>
    <div className="as-conversa" role="log" aria-label="Conversa">
      {conversa.map((c, n) => <div className="as-turno" key={n} ref={n === conversa.length - 1 ? ultima : undefined}>
        <p className="as-pergunta">{c.pergunta}</p>
        <Resposta {...props} pergunta={c.pergunta} mes={c.mes ?? mes} />
      </div>)}
    </div>
    <div className="as-rodape">
      <div className="as-chips" role="group" aria-label="Sugestões">
        {perguntas.filter(([texto]) => !feitas.includes(texto)).slice(0, 4).map(([texto]) =>
          <button type="button" key={texto} onClick={() => perguntar(texto)}>{texto}</button>)}
      </div>
      {formulario}
    </div>
  </section>
}
