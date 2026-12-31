// Central de Inteligência: regras fixas sobre os registros da empresa. Cada aviso mostra a conta feita e de onde veio.
import { useMemo, useState } from 'react'
import { PiBellRinging, PiCaretRight, PiChartPieSlice, PiCheckCircleFill, PiCoinsFill, PiFlask, PiHandCoinsFill, PiLightbulbFill, PiListChecks, PiQuestionFill, PiRepeatFill, PiScales, PiTagFill, PiWalletFill } from 'react-icons/pi'
import { Selo } from '../Icones'
import { Resumo } from '../Resumo'
import { curta } from '../regras/dados'
import { moeda, valorEmCentavos } from '../regras/financas'
import { aReceber } from '../regras/empresa'
import { projetar } from '../regras/fluxo'
import { analisar, comparar, orcado, simular } from '../regras/inteligencia'
import { Mes, nomeMes, plural } from '../regras/texto'
import { GraficoSaldo } from './GraficoSaldo'
import { Bloco, Nota, Topo, Vazio } from './Pecas'

const icones = { caixa: PiWalletFill, vencimento: PiCoinsFill, receber: PiHandCoinsFill, concentracao: PiTagFill, recorrente: PiRepeatFill, economia: PiLightbulbFill, orcamento: PiTagFill, dados: PiQuestionFill }
const graus = { 3: ['Urgente', 'rosa'], 2: ['Atenção', 'ambar'], 1: ['Bom saber', 'azul'] }
const abas = [['avisos', 'Avisos', PiBellRinging], ['comparar', 'Comparar', PiScales], ['orcamento', 'Orçamento', PiChartPieSlice], ['cenarios', 'Cenários', PiFlask]]

export function Central(props) {
  const { empresa, itens, fixos, hoje, mes, setMes, oculto, setOculto } = props
  const [aba, setAba] = useState('avisos')
  const avisos = useMemo(() => analisar(empresa, itens, hoje, fixos), [empresa, itens, hoje, fixos])
  const Tela = { avisos: Avisos, comparar: Comparar, orcamento: Orcamento, cenarios: Cenarios }[aba]
  return <>
    <Topo titulo="Central de Inteligência" {...{ hoje, oculto, setOculto }} {...(['comparar', 'orcamento'].includes(aba) && { mes, setMes })} />
    <nav className="fin-abas em-abas" aria-label="Partes da central">{abas.map(([id, texto, Icone]) =>
      <button type="button" key={id} aria-current={aba === id ? 'page' : undefined} onClick={() => setAba(id)}><Icone aria-hidden="true" />{texto}</button>)}</nav>
    <Tela {...props} {...{ avisos, setAba }} />
  </>
}

function Avisos({ avisos, setAba, navegar, setJanela, dinheiro, empresa, conferir }) {
  const ir = destino => destino === 'saldo' ? setJanela({ tipo: 'saldo' }) : destino === 'orcamento' ? setAba('orcamento') : navegar(destino)
  if (!avisos.length) return <Bloco><p className="em-feito"><PiCheckCircleFill aria-hidden="true" /><span>Nenhum aviso hoje. Quanto mais você anota, melhor a leitura.</span></p></Bloco>
  return <>
    <Resumo dados={[3, 2, 1].map(g => [graus[g][0], String(avisos.filter(a => a.grau === g).length), g === 3 && avisos.some(a => a.grau === 3) && 'atraso'])} />
    <div className="em-avisos">{avisos.map(a => <article className="fin-card em-bloco em-aviso" key={a.id}>
      <div className="em-aviso-topo"><Selo icone={icones[a.tipo]} tom={graus[a.grau][1]} /><div><small>{graus[a.grau][0]} · {a.periodo}</small><h2>{a.titulo}</h2></div></div>
      {a.valor != null && <p className="em-aviso-valor">{a.rotulo && <small>{a.rotulo}</small>}<strong>{dinheiro(a.valor)}</strong></p>}
      <p>{a.texto}</p>
      {a.calculo?.length > 0 && <details className="em-tabela"><summary>Ver a conta</summary>
        <dl className="em-conta">{a.calculo.map(([nome, v]) => <div key={nome}><dt>{nome}</dt><dd>{dinheiro(v)}</dd></div>)}</dl>
        {a.referencia && <dl className="em-conta em-referencia"><div><dt>{a.referencia[0]}</dt><dd>{dinheiro(a.referencia[1])}</dd></div></dl>}
      </details>}
      {a.limite && <p><small>{a.limite}</small></p>}
      {a.tipo === 'receber' && a.registros.map(r => <Lembrete key={r.id} {...{ r, empresa, conferir }} />)}
      <div className="em-aviso-acoes">
        {a.registros.length > 0 && <button type="button" className="fin-link" onClick={() => setJanela({ tipo: 'origem', titulo: a.titulo, registros: a.registros })}><PiListChecks aria-hidden="true" />{plural(a.registros.length, 'lançamento', 'lançamentos')}</button>}
        <button type="button" className="fin-link" onClick={() => ir(a.acao[0])}>{a.acao[1]}<PiCaretRight aria-hidden="true" /></button>
      </div>
    </article>)}</div>
    <Nota>Os avisos usam só o que está anotado aqui e regras fixas, sem inteligência artificial. São pontos para revisar, não promessa de economia nem conselho de investimento.</Nota>
  </>
}

// Antes de copiar, relê a situação: quem já pagou não recebe cobrança. O app não envia nada.
function Lembrete({ r, empresa, conferir }) {
  const [estado, setEstado] = useState('')
  async function copiar() {
    setEstado('Conferindo…')
    try {
      const venda = empresa.receber.find(v => v.id === r.id)
      const [atual] = aReceber({ receber: [venda] }, await conferir(r.id), new Date().toLocaleDateString('sv-SE'))
      if (atual.recebida) return setEstado('Esta venda já aparece como recebida. Recarregue a página e não envie o lembrete.')
      const quem = r.quem || ''
      await navigator.clipboard.writeText('Oi' + (quem ? ', ' + quem : '') + '! Tudo bem? Passando para lembrar de “' + venda.nome + '”, no valor de ' + moeda(atual.valor) + ', que venceu em ' + new Date(venda.data + 'T12:00').toLocaleDateString('pt-BR') + '. Se já pagou, pode desconsiderar. Obrigado!')
      setEstado('Situação conferida e mensagem copiada. Cole onde preferir.')
    } catch {
      setEstado('Não deu para conferir a situação agora, então o lembrete não foi copiado.')
    }
  }
  return <div className="em-lembrete"><span>{r.nome}{r.quem && ', ' + r.quem}</span><button type="button" className="fin-link" aria-label={'Copiar lembrete de ' + r.nome} onClick={copiar}>Copiar lembrete</button>
    <small role="status">{estado}</small></div>
}

function Comparar({ itens, mes, hoje, dinheiro }) {
  const c = comparar(itens, mes, hoje)
  const vazio = c.linhas.every(l => !l.antes && !l.agora)
  const mudou = l => l.diferenca === 0 ? 'Igual' : (l.diferenca > 0 ? '+ ' : '− ') + dinheiro(Math.abs(l.diferenca)) + (l.antes ? ' (' + Math.round(Math.abs(l.diferenca) / l.antes * 100) + '%)' : '')
  const tabela = linhas => <div className="em-rolagem"><table className="em-relatorio em-simples"><thead><tr><th scope="col"><span className="em-so-leitor">Item</span></th><th scope="col">{nomeMes(c.antes)}</th><th scope="col">{nomeMes(mes)}</th><th scope="col">Mudança</th></tr></thead>
    <tbody>{linhas.map(l => <tr key={l.nome}><th scope="row">{l.nome}</th><td>{dinheiro(l.antes)}</td><td>{dinheiro(l.agora)}</td><td>{mudou(l)}</td></tr>)}</tbody></table></div>
  return <Bloco titulo={Mes(mes) + ' e ' + nomeMes(c.antes)} detalhe={c.parcial ? 'Até o dia ' + c.dia + ' dos dois meses, para a comparação ser justa' : 'Mês inteiro, pelo que entrou e saiu'}>
    {vazio ? <Vazio>Não há movimento nesses dois meses para comparar.</Vazio> : <>{tabela(c.linhas)}{c.categorias.length > 0 && <><h3 className="em-sub">Saídas por categoria</h3>{tabela(c.categorias)}</>}</>}
  </Bloco>
}

function Orcamento({ itens, mes, hoje, dinheiro, abrir, setJanela }) {
  const lista = orcado(itens, mes, hoje)
  const novo = () => abrir({ tipo: 'limite', so: true })
  return <Bloco titulo={'Orçamento de ' + nomeMes(mes)} detalhe="O que saiu mais o que ainda vence no mês" acao={<button type="button" className="fin-link" onClick={novo}>Definir limite</button>}>
    {!lista.length && <Vazio>Defina quanto quer gastar por mês em cada categoria e acompanhe aqui.</Vazio>}
    {lista.map(o => {
      const parte = o.total / o.limite, resta = o.limite - o.total
      return <div className="em-parte" key={o.id}>
        <span><b>{o.categoria}</b><small>Saiu {dinheiro(o.gasto)}{o.aberto > 0 && ' · ainda vence ' + dinheiro(o.aberto)}</small></span>
        <span className="em-direita"><strong>{dinheiro(o.total)}</strong><small data-atraso={resta < 0 || undefined}>{resta < 0 ? 'passou ' + dinheiro(-resta) : 'de ' + dinheiro(o.limite)}</small></span>
        <progress aria-label={o.categoria + ', ' + Math.floor(parte * 100) + '% do limite'} max={o.limite} value={Math.min(o.total, o.limite)} data-perto={parte >= .8 || undefined} />
        <span className="em-aviso-acoes">{o.registros.length > 0 && <button type="button" className="fin-link" aria-label={'Lançamentos de ' + o.categoria} onClick={() => setJanela({ tipo: 'origem', titulo: 'Orçamento de ' + o.categoria, registros: o.registros })}>{plural(o.registros.length, 'lançamento', 'lançamentos')}</button>}
          <button type="button" className="fin-link" aria-label={'Mudar limite de ' + o.categoria} onClick={() => abrir({ item: itens.find(i => i.id === o.id) })}>Mudar limite</button></span>
      </div>
    })}
  </Bloco>
}

function Cenarios({ empresa, itens, fixos, hoje, oculto, dinheiro, setJanela }) {
  const p = useMemo(() => projetar(empresa, itens, hoje, 90, fixos), [empresa, itens, hoje, fixos])
  const [categoria, setCategoria] = useState('')
  const [corte, setCorte] = useState(0)
  const [antecipar, setAntecipar] = useState([])
  const [taxa, setTaxa] = useState('')
  const futuras = p.lista.filter(e => e.sentido === 'saida' && e.vencimento >= hoje)
  const vendas = p.lista.filter(e => e.fonte === 'venda' && e.data > hoje)
  const porTaxa = valorEmCentavos(taxa) / 100 || 0
  const invalida = porTaxa > 100
  const s = simular(p, { categoria, corte, antecipar, taxa: invalida ? 0 : porTaxa })
  if (!futuras.length && !vendas.length) return <Bloco titulo="E se…?"><Vazio>Anote contas a pagar e vendas a receber para simular cenários.</Vazio></Bloco>
  return <div className="em-duas">
    <Bloco titulo="E se…?" detalhe="Simulação para os próximos 90 dias. Nada é gravado nem movimentado.">
      <div className="fin-form em-cenario">
        <label>Reduzir gastos em<select value={categoria} onChange={e => setCategoria(e.target.value)}><option value="">Todas as categorias</option>{[...new Set(futuras.map(e => e.categoria))].sort().map(c => <option key={c}>{c}</option>)}</select></label>
        <label>Quanto reduzir: {corte}%<input type="range" min="0" max="50" step="5" value={corte} onChange={e => setCorte(Number(e.target.value))} /></label>
        {vendas.length > 0 && <fieldset><legend>Receber antes, hoje</legend>
          {vendas.slice(0, 12).map(v => <label key={v.id}><input type="checkbox" checked={antecipar.includes(v.id)} onChange={() => setAntecipar(a => a.includes(v.id) ? a.filter(i => i !== v.id) : [...a, v.id])} /><span>{v.nome}<small>{curta(v.data)} · {dinheiro(v.valor)}</small></span></label>)}
          {vendas.length > 12 && <small>Mostrando as 12 primeiras.</small>}
        </fieldset>}
        {antecipar.length > 0 && <label>Desconto cobrado para antecipar, em %<input inputMode="decimal" maxLength={6} placeholder="Ex. 3,5" value={taxa} onChange={e => setTaxa(e.target.value)} />{invalida && <small role="alert">Use até 100%.</small>}</label>}
      </div>
    </Bloco>
    <Bloco titulo="Como ficaria" acao={!p.conhecido && <button type="button" className="fin-link" onClick={() => setJanela({ tipo: 'saldo' })}>Informar saldo</button>}>
      <GraficoSaldo series={[{ nome: 'Como está', serie: 'sai', pontos: p.pontos }, { nome: 'Cenário', serie: 'entra', pontos: s.pontos }]} conhecido={p.conhecido} {...{ oculto, dinheiro }} />
      <dl className="em-conta">
        <div><dt>{p.conhecido ? 'Saldo' : 'Variação'} em 90 dias, como está</dt><dd>{dinheiro(p.final)}</dd></div>
        {s.cortado > 0 && <div><dt>Gastos reduzidos</dt><dd>+ {dinheiro(s.cortado)}</dd></div>}
        {s.custo > 0 && <div><dt>Desconto da antecipação</dt><dd>− {dinheiro(s.custo)}</dd></div>}
        <div data-total><dt>No cenário</dt><dd>{dinheiro(s.final)}</dd></div>
        {p.conhecido && <div><dt>Menor saldo no caminho</dt><dd>{p.menor.saldo === s.menor.saldo ? dinheiro(s.menor.saldo) : 'de ' + dinheiro(p.menor.saldo) + ' para ' + dinheiro(s.menor.saldo)}</dd></div>}
      </dl>
      <p>{!p.conhecido ? 'Sem o saldo de hoje, dá para ver a diferença entre os cenários, mas não se vai faltar dinheiro.' : s.falta ? 'Mesmo assim, pode faltar dinheiro em ' + curta(s.falta.data).replace(/\.$/, '') + '.' : p.falta ? 'Neste cenário, o saldo não fica negativo.' : 'O saldo não fica negativo em nenhum dos dois.'}</p>
      <Nota>Antecipar muda a data do dinheiro, não aumenta a venda. Confira a taxa com o seu banco ou a maquininha antes de decidir.</Nota>
    </Bloco>
  </div>
}
