// Carteira de investimentos: total, distribuição por classe, posições, moedas e comparador.
import { PiArrowDownRight, PiArrowUpRight, PiBuildingsFill, PiChartLineUpFill, PiChartPieSliceFill, PiPiggyBankFill, PiShieldCheckFill, PiTagFill } from 'react-icons/pi'
import { Comparador, Moedas } from './Mercado'
import { Selo } from './Icones'
import { Acoes } from './Registros'
import { Destaque } from './Destaque'
import { areas, curta } from './regras/dados'
import { useMercado } from './regras/useMercado'
import { moeda } from './regras/financas'

const icones = { 'Renda fixa':PiShieldCheckFill, 'Ações':PiChartLineUpFill, Fundos:PiBuildingsFill, 'Previdência':PiChartPieSliceFill, 'Poupança':PiPiggyBankFill }
const porcento = n => (n > 0 ? '+' : '') + n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%'

function Retorno({ valor, custo, oculto }) {
  if (oculto || !custo) return <span className="iv-retorno">{oculto ? '••••' : '—'}</span>
  const n = (valor - custo) / custo * 100
  return <span className="iv-retorno" data-queda={n < 0 || undefined}>{n < 0 ? <PiArrowDownRight /> : <PiArrowUpRight />}{porcento(n)}</span>
}

export function Investimentos({ itens, oculto, abrir, hoje }) {
  const mercado = useMercado(hoje)
  const carteira = itens.filter(i => i.tipo === 'investimento').sort((a, b) => b.valor - a.valor)
  const soma = k => carteira.reduce((v, i) => v + i[k], 0)
  const total = soma('valor'), custo = soma('custo')
  const exibir = v => oculto ? '••••' : moeda(v)
  const classes = [...carteira.reduce((m, i) => m.set(i.classe, (m.get(i.classe) || 0) + i.valor), new Map())].sort((a, b) => b[1] - a[1])
  return <>
    <section className="iv-abre">
      {carteira.length ? <Destaque rotulo="Valor atual" valor={exibir(total)} dados={[['Total aplicado', exibir(custo)], ['Variação sobre o custo', exibir(total - custo)]]}>
        <Retorno valor={total} custo={custo} oculto={oculto} />
      </Destaque> : <div className="iv-convite">
        <h2>Veja tudo o que você investe em um lugar só</h2>
        <p>Cadastre uma posição e informe o valor aplicado e o saldo atual.</p>
        <button className="fin-btn" onClick={() => abrir({ tipo: 'investimento' })}>Cadastrar investimento</button>
      </div>}
      <img src="/img/investir/capa.webp" alt="" width="900" height="838" />
    </section>
    <div className="fin-grid">
      <article className="fin-card">
        <h2>Minha carteira</h2>
        {!carteira.length && <p>Suas posições aparecem aqui.</p>}
        {classes.length > 1 && !oculto && <>
          <div className="dq-barra" aria-hidden="true">{classes.map(([c, v], n) => <i key={c} data-n={n} style={{ flexGrow: v }} />)}</div>
          <ul className="iv-classes">{classes.map(([c, v], n) => <li key={c} data-n={n}>{c} <b>{(v / total * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%</b></li>)}</ul>
        </>}
        {carteira.map(i => <div className="iv-posicao" key={i.id}>
          <Selo icone={icones[i.classe] || PiTagFill} />
          <div><b>{i.nome}</b><small>{i.classe}, {areas[i.area].toLowerCase()}</small><small>Atualizado em {curta(i.data)}</small></div>
          <div><b>{exibir(i.valor)}</b><Retorno valor={i.valor} custo={i.custo} oculto={oculto} /></div>
          <Acoes item={i} abrir={abrir} />
        </div>)}
        {carteira.length > 0 && <p>Incluído no patrimônio. Atualize os valores conforme seu extrato.</p>}
      </article>
      <Moedas {...mercado} />
    </div>
    <Comparador hoje={hoje} {...mercado} />
  </>
}
