import { useMemo, useState } from 'react'
import { PiArrowDownLeft, PiArrowUpRight, PiHandCoins, PiReceipt } from 'react-icons/pi'
import { Atalhos } from '../Atalhos'
import { Opcoes } from '../Campos'
import { IconeRegistro } from '../Icones'
import { Resumo } from '../Resumo'
import { curta } from '../regras/dados'
import { historico, resultado } from '../regras/empresa'
import { diario, lancamentos, projetar, semSaldo } from '../regras/fluxo'
import { Mes, nomeMes, plural, porcento } from '../regras/texto'
import { GraficoSaldo } from './GraficoSaldo'
import { Lancamentos } from './Lancamentos'
import { Bloco, Nota, Topo, Vazio } from './Pecas'

const prazos = [['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias']]
export function Caixa(props) {
  const { empresa, itens, fixos, hoje, mes, setMes, oculto, setOculto, dinheiro, registrar, setJanela } = props
  const [prazo, setPrazo] = useState('30')
  const r = resultado(itens, mes, hoje)
  const p = useMemo(() => projetar(empresa, itens, hoje, Number(prazo), fixos), [empresa, itens, hoje, prazo, fixos])
  const doMes = useMemo(() => lancamentos(empresa, itens, hoje).filter(l => l.data.startsWith(mes)), [empresa, itens, hoje, mes])
  return <>
    <Topo titulo="Fluxo de caixa" {...{ mes, setMes, hoje, oculto, setOculto }} />
    <Resumo dados={[['Saldo de hoje', p.conhecido ? dinheiro(p.saldo) : 'A informar', p.saldo < 0 && 'atraso'], p.conhecido && ['Em ' + prazo + ' dias', dinheiro(p.final), p.final < 0 && 'atraso'], [Mes(mes) + (mes === hoje.slice(0, 7) ? ' até agora' : ''), dinheiro(r.saldo)]]} />
    <Atalhos rotulo="Registrar no caixa" itens={[
      ['Entrada', PiArrowDownLeft, () => registrar('entrada')], ['Saída', PiArrowUpRight, () => registrar('saida')],
      ['A receber', PiHandCoins, () => setJanela({ tipo: 'receber' })], ['A pagar', PiReceipt, () => registrar('conta')],
    ]} />
    <Projecao {...props} {...{ p, prazo, setPrazo }} />
    <div className="em-duas">
      <Grafico dados={historico(itens, mes, 6, hoje)} {...{ mes, setMes, oculto, dinheiro }} />
      <Bloco titulo={'Resultado de ' + nomeMes(mes)} detalhe="Pelo que entrou e saiu de verdade">
        <dl className="em-conta">
          <div><dt>Entradas</dt><dd>{dinheiro(r.entradas)}</dd></div>
          {r.linhas.map(([nome, valor]) => <div key={nome}><dt>{nome}</dt><dd>− {dinheiro(valor)}</dd></div>)}
          <div data-total><dt>{r.saldo < 0 ? 'Faltou' : 'Sobrou'}</dt><dd>{dinheiro(Math.abs(r.saldo))}</dd></div>
        </dl>
        {r.margem != null && r.saldo >= 0 && !oculto && <p>De cada R$ 100 que entraram, sobraram R$ {Math.round(r.margem)}. Isso é {porcento(r.margem)} do total.</p>}
      </Bloco>
    </div>
    <Diario {...props} />
    <Lancamentos key={mes} {...props} linhas={doMes} titulo={'Lançamentos de ' + nomeMes(mes)} arquivo={'caixa-' + mes} />
  </>
}

function Projecao({ empresa, itens, hoje, p, prazo, setPrazo, oculto, dinheiro, abrir, setJanela }) {
  const [limite, setLimite] = useState(6)
  const contato = id => empresa.contatos.find(c => c.id === id)?.nome
  const soltos = p.conhecido ? semSaldo(empresa, itens, hoje.slice(0, 7), hoje) : []
  const total = lista => lista.reduce((s, i) => s + i.valor, 0)
  return <Bloco titulo="Como fica o caixa" detalhe="Saldo de hoje, mais o que deve entrar, menos o que deve sair"
    acao={<button type="button" className="fin-link" onClick={() => setJanela({ tipo: 'saldo' })}>{p.conhecido ? 'Ajustar saldo' : 'Informar saldo'}</button>}>
    <div className="em-prazo"><Opcoes legenda="Olhar para os próximos" nome="prazo" valor={prazo} mudar={v => { setPrazo(v); setLimite(6) }} opcoes={prazos} /></div>
    {p.falta && !oculto && <Nota alerta>{p.saldo < 0 ? 'O saldo já está negativo.' : 'Pode faltar dinheiro em ' + curta(p.falta.data).replace(/\.$/, '') + '. O saldo previsto nesse dia é ' + dinheiro(p.falta.saldo) + '.'}</Nota>}
    <GraficoSaldo series={[{ nome: p.conhecido ? 'Saldo previsto' : 'Variação', serie: 'entra', pontos: p.pontos }]} conhecido={p.conhecido} {...{ oculto, dinheiro }} />
    <dl className="em-tres">
      <div><dt>Deve entrar</dt><dd>{dinheiro(p.entrar)}</dd></div>
      <div><dt>Deve sair</dt><dd>{dinheiro(p.sair)}</dd></div>
      <div><dt>{p.conhecido ? 'Menor saldo, ' + curta(p.menor.data) : 'Diferença'}</dt><dd data-baixo={(p.conhecido ? p.menor.saldo : p.final) < 0 || undefined}>{dinheiro(p.conhecido ? p.menor.saldo : p.final)}</dd></div>
    </dl>
    {!p.lista.length && <Vazio>Nada previsto. Use “A receber” e “A pagar” para ver o que vem pela frente.</Vazio>}
    {p.lista.slice(0, limite).map(e => {
      const entra = e.sentido === 'entrada'
      const baixavel = e.fonte === 'venda' || ['conta', 'divida'].includes(e.fonte) && e.numero === (e.item.pagas ?? 0) + 1
      return <div className="em-linha" key={e.id + '-' + (e.numero || '') + e.data}>
        <IconeRegistro item={e.item || { tipo: e.sentido, nome: e.nome, categoria: e.categoria }} />
        <span><b>{e.nome}</b><small data-atraso={e.atrasada || undefined}>{[(e.atrasada ? 'Em atraso, ' : '') + curta(e.vencimento), contato(e.contatoId), e.parcelas > 1 && 'parcela ' + e.numero + '/' + e.parcelas, { fixo: 'todo mês', cartao: 'cartão', equipe: 'estimativa' }[e.fonte]].filter(Boolean).join(' · ')}</small></span>
        <strong>{entra ? '+ ' : '− '}{dinheiro(e.valor)}</strong>
        {baixavel ? <button type="button" className="fin-link" aria-label={(entra ? 'Anotar recebimento de ' : 'Anotar pagamento de ') + e.nome}
          onClick={() => entra ? setJanela({ tipo: 'baixa', item: e }) : abrir({ acao: 'pagar', item: e.item })}>{entra ? 'Recebi' : 'Paguei'}</button> : <i />}
      </div>
    })}
    {p.lista.length > limite && <button type="button" className="fin-link" onClick={() => setLimite(limite + 20)}>Mostrar mais ({p.lista.length - limite})</button>}
    {p.fora.length > 0 && <Nota>{plural(p.fora.length, 'venda atrasada soma', 'vendas atrasadas somam')} {dinheiro(total(p.fora))} e não {p.fora.length === 1 ? 'entrou' : 'entraram'} na conta, porque não há data certa para receber.</Nota>}
    {p.aConfirmar.length > 0 && <Nota>{plural(p.aConfirmar.length, 'pagamento da equipe passou', 'pagamentos da equipe passaram')} do dia sem anotação. Se já pagou, anote; se não, o saldo previsto está maior do que deveria.</Nota>}
    {soltos.length > 0 && <Nota>{plural(soltos.length, 'movimento deste mês não diz', 'movimentos deste mês não dizem')} de qual conta saiu ou entrou, então {soltos.length === 1 ? 'ficou' : 'ficaram'} fora do saldo. Edite e escolha a conta, ou informe o dinheiro em caixa.</Nota>}
  </Bloco>
}

function Diario({ empresa, itens, fixos, mes, hoje, dinheiro }) {
  const d = useMemo(() => diario(empresa, itens, mes, hoje, fixos), [empresa, itens, mes, hoje, fixos])
  if (!d.linhas.length) return null
  return <Bloco titulo={Mes(mes) + ', dia a dia'} detalhe={d.conhecido ? 'Saldo no fim de cada dia com movimento' : 'Sem saldo informado, começa em zero'}>
    <dl className="em-tres em-quatro">
      {[['Saldo inicial', d.inicial], ['Entradas', d.realizado.entra + d.previsto.entra], ['Saídas', d.realizado.sai + d.previsto.sai], ['Saldo final', d.final]].map(([n, v]) => <div key={n}><dt>{n}</dt><dd data-baixo={v < 0 || undefined}>{dinheiro(v)}</dd></div>)}
    </dl>
    <details className="em-tabela"><summary>Ver os dias</summary><div className="em-rolagem"><table className="em-relatorio">
      <thead><tr><th scope="col">Dia</th><th scope="col">Entrou</th><th scope="col">Saiu</th><th scope="col">Saldo</th></tr></thead>
      <tbody>{d.linhas.map(l => <tr key={l.data + l.previsto}><th scope="row">{curta(l.data)}{l.previsto && <small> previsto</small>}</th><td>{l.entra ? dinheiro(l.entra) : '–'}</td><td>{l.sai ? dinheiro(l.sai) : '–'}</td><td data-baixo={l.saldo < 0 || undefined}>{dinheiro(l.saldo)}</td></tr>)}</tbody>
    </table></div></details>
  </Bloco>
}

// Seis meses, entradas ao lado das saídas. Tocar em um mês abre aquele mês na tela inteira.
function Grafico({ dados, mes, setMes, oculto, dinheiro }) {
  const [foco, setFoco] = useState(null)
  const maior = Math.max(1, ...dados.flatMap(d => [d.entradas, d.saidas]))
  const visto = dados.find(d => d.mes === foco) || dados.at(-1)
  const curto = m => new Date(m + '-01T12:00').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
  return <Bloco titulo="Últimos 6 meses">
    <div className="em-legenda"><span data-serie="entra">Entradas <b>{dinheiro(visto.entradas)}</b></span><span data-serie="sai">Saídas <b>{dinheiro(visto.saidas)}</b></span><small>{nomeMes(visto.mes)}</small></div>
    {oculto ? <Vazio>Valores ocultos.</Vazio> : <div className="em-grafico" onMouseLeave={() => setFoco(null)}>
      {dados.map(d => <button type="button" key={d.mes} aria-pressed={d.mes === mes} data-foco={d.mes === visto.mes || undefined}
        aria-label={nomeMes(d.mes) + ': entradas ' + dinheiro(d.entradas) + ', saídas ' + dinheiro(d.saidas) + '. Abrir o mês'}
        onMouseEnter={() => setFoco(d.mes)} onFocus={() => setFoco(d.mes)} onBlur={() => setFoco(null)} onClick={() => { setFoco(null); setMes(d.mes) }}>
        <span><i data-serie="entra" style={{ height: d.entradas / maior * 100 + '%' }} /><i data-serie="sai" style={{ height: d.saidas / maior * 100 + '%' }} /></span>
        {curto(d.mes)}
      </button>)}
    </div>}
    {!oculto && <details className="em-tabela"><summary>Ver em números</summary><table>
      <thead><tr><th scope="col">Mês</th><th scope="col">Entradas</th><th scope="col">Saídas</th><th scope="col">Saldo</th></tr></thead>
      <tbody>{dados.map(d => <tr key={d.mes}><th scope="row">{curto(d.mes)}</th>{[d.entradas, d.saidas, d.saldo].map((v, i) => <td key={i}>{dinheiro(v)}</td>)}</tr>)}</tbody>
    </table></details>}
  </Bloco>
}
