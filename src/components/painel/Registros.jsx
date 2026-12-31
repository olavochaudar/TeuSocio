// Cards dos registros: lançamentos por dia, contas, dívidas, metas e limites.
import { PiArrowUUpLeft, PiCheck, PiCheckCircle, PiCreditCard, PiPencilSimple, PiTrash } from 'react-icons/pi'
import { IconeCategoria, IconeRegistro } from './Icones'
import { curta, iso } from './regras/dados'
import { parcelasDe, restante } from './regras/motor'

const DIA = 86400000
const meioDia = data => new Date(data + 'T12:00')
const numerica = data => meioDia(data).toLocaleDateString('pt-BR')
const distancia = (data, hoje) => Math.round((meioDia(data) - meioDia(hoje)) / DIA)

function prazo(data, hoje) {
  const dias = distancia(data, hoje)
  if (dias < 0) return ['atraso', dias === -1 ? 'Atrasada há 1 dia' : 'Atrasada há ' + -dias + ' dias']
  if (dias === 0) return ['perto', 'Vence hoje']
  if (dias === 1) return ['perto', 'Vence amanhã']
  if (dias <= 7) return ['perto', 'Vence em ' + dias + ' dias']
  return ['longe', 'Vence em ' + numerica(data)]
}

function nomeDoDia(data, hoje) {
  const dias = distancia(data, hoje)
  if (dias === 0) return 'Hoje'
  if (dias === -1) return 'Ontem'
  if (dias === 1) return 'Amanhã'
  return meioDia(data).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function Acoes({ item, abrir }) {
  return <div className="fin-acoes">
    <button aria-label={'Editar ' + item.nome} onClick={() => abrir({ item })}><PiPencilSimple /></button>
    <button aria-label={'Excluir ' + item.nome} onClick={() => abrir({ acao: 'excluir', item })}><PiTrash /></button>
  </div>
}

// O total do dia soma todos os registros filtrados, mesmo os que ainda não apareceram na lista.
export function ListaPorDia({ registros, limite, linha, dinheiro }) {
  const hoje = iso(new Date())
  const dias = new Map()
  registros.forEach((item, posicao) => {
    const dia = dias.get(item.data) || { total: 0, itens: [] }
    dia.total += item.tipo === 'entrada' ? item.valor : -item.valor
    if (posicao < limite) dia.itens.push(item)
    dias.set(item.data, dia)
  })
  return [...dias].filter(([, dia]) => dia.itens.length).map(([data, dia]) => <section className="rg-dia" key={data}>
    <header><h3>{nomeDoDia(data, hoje)}</h3><span>{dia.total < 0 ? '− ' : '+ '}{dinheiro(Math.abs(dia.total))}</span></header>
    <div>{dia.itens.map(linha)}</div>
  </section>)
}

function Topo({ item, icone, children }) {
  return <div className="rg-topo">
    {icone || <IconeRegistro item={item} />}
    <div><h2>{item.nome}</h2><small>{item.categoria}</small></div>
    {children}
  </div>
}

export function CardCompromisso({ item, hoje, dinheiro, abrir, verCartao, estornavel, pago = 0 }) {
  const parcelas = parcelasDe(item)
  const proxima = parcelas[item.pagas]
  const [tom, texto] = proxima ? prazo(proxima.data, hoje) : ['pago', 'Quitada']
  const parcelada = item.parcelas > 1
  return <article className="fin-card rg-card" data-tom={tom}>
    <Topo item={item}>{!item.cartaoId && <Acoes {...{ item, abrir }} />}</Topo>
    <div className="rg-valor">
      <div><small>{!proxima ? 'Total pago' : parcelada ? 'Parcela ' + proxima.numero + ' de ' + item.parcelas : 'Valor'}</small>
        <strong>{dinheiro(proxima ? proxima.valor - pago : item.valor)}</strong>
        {pago > 0 && proxima && <small>Já pagou {dinheiro(pago)} de {dinheiro(proxima.valor)}</small>}</div>
      <span className="rg-prazo">{tom === 'pago' && <PiCheckCircle />}{texto}</span>
    </div>
    {parcelada && <div className="rg-andamento">
      {item.parcelas <= 24
        ? <div className="rg-parcelas" aria-hidden="true">{parcelas.map(p => <i key={p.numero} data-paga={p.numero <= item.pagas || undefined} />)}</div>
        : <progress aria-hidden="true" max={item.parcelas} value={item.pagas} />}
      <small>{item.pagas} de {item.parcelas} pagas{proxima && <> · Restam {dinheiro(restante(item) - pago)}</>}</small>
    </div>}
    {(proxima || estornavel) && <div className="rg-botoes">
      {proxima && (item.cartaoId
        ? verCartao ? <button className="rg-acao" onClick={verCartao}><PiCreditCard />Ver cartão</button> : <small>Compra no cartão</small>
        : <button className="rg-acao" onClick={() => abrir({ acao: 'pagar', item })}><PiCheck />Dar baixa</button>)}
      {estornavel && <button className="fin-link" onClick={() => abrir({ acao: 'estornar', item })}><PiArrowUUpLeft />Desfazer último pagamento</button>}
    </div>}
    {parcelada && <details><summary>Ver parcelas</summary>
      {parcelas.map(p => <p key={p.numero}><span>{p.numero}. {curta(p.data)}</span><b>{dinheiro(p.valor)}</b><small>{p.numero <= item.pagas ? 'Paga' : 'Em aberto'}</small></p>)}
    </details>}
  </article>
}

export function CardMeta({ item, hoje, dinheiro, abrir }) {
  const parte = Math.min(1, item.valor / item.alvo)
  const pronta = item.valor >= item.alvo
  const falta = item.alvo - item.valor
  const [de, ate] = [meioDia(hoje), meioDia(item.data)]
  const meses = (ate.getFullYear() - de.getFullYear()) * 12 + ate.getMonth() - de.getMonth() + 1
  // Arredonda para baixo: 100% só aparece quando a meta foi mesmo alcançada.
  const porcento = Math.floor(parte * 100) + '%'
  const anel = <span className="rg-anel" role="img" aria-label={porcento + ' da meta'}>
    <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" pathLength="100" />
      {parte > 0 && <circle cx="32" cy="32" r="28" pathLength="100" strokeDasharray={parte * 100 + ' 100'} />}</svg>
    {pronta ? <PiCheck aria-hidden="true" /> : <b aria-hidden="true">{porcento}</b>}
  </span>
  return <article className="fin-card rg-card" data-tom={pronta ? 'pago' : item.data < hoje ? 'atraso' : 'longe'}>
    <Topo item={item} icone={anel}><Acoes {...{ item, abrir }} /></Topo>
    <div className="rg-valor">
      <div><small>Guardado</small><strong>{dinheiro(item.valor)}</strong><small>de {dinheiro(item.alvo)}</small></div>
      <span className="rg-prazo">{pronta ? 'Meta alcançada' : item.data < hoje ? 'Prazo encerrado' : 'Até ' + numerica(item.data)}</span>
    </div>
    {!pronta && <dl className="rg-dados">
      <div><dt>Faltam</dt><dd>{dinheiro(falta)}</dd></div>
      {item.data < hoje ? <div><dt>Novo prazo</dt><dd>Edite a meta</dd></div>
        : <div><dt>Guarde por mês</dt><dd>{dinheiro(Math.ceil(falta / meses))}</dd></div>}
    </dl>}
  </article>
}

export function CardLimite({ item, usado, dinheiro, abrir }) {
  const parte = usado / item.valor
  const tom = parte > 1 ? 'atraso' : parte >= .8 ? 'perto' : 'longe'
  return <article className="fin-card rg-card" data-tom={tom}>
    <Topo item={item} icone={<IconeCategoria categoria={item.categoria} />}><Acoes {...{ item, abrir }} /></Topo>
    <div className="rg-valor">
      <div><small>{parte > 1 ? 'Acima do limite em' : 'Disponível'}</small><strong>{dinheiro(Math.abs(item.valor - usado))}</strong></div>
      <span className="rg-prazo">{Math.floor(parte * 100)}% usado</span>
    </div>
    <div className="rg-andamento">
      <progress aria-label={item.nome} max={item.valor} value={Math.min(usado, item.valor)} />
      <small>{dinheiro(usado)} de {dinheiro(item.valor)}</small>
    </div>
  </article>
}
