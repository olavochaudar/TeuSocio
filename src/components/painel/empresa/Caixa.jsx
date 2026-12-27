import { useState } from 'react'
import { PiArrowDownLeft, PiArrowUpRight, PiHandCoins, PiReceipt } from 'react-icons/pi'
import { Atalhos } from '../Atalhos'
import { IconeRegistro } from '../Icones'
import { Acoes, ListaPorDia } from '../Registros'
import { Resumo } from '../Resumo'
import { curta, porData } from '../regras/dados'
import { exportar } from '../regras/extrato'
import { doNegocio, historico, previsao, resultado } from '../regras/empresa'
import { nomeMes, porcento } from '../regras/texto'
import { Bloco, Topo, Vazio } from './Pecas'

export function Caixa({ empresa, itens, hoje, mes, setMes, oculto, setOculto, dinheiro, abrir, registrar, setJanela }) {
  const [limite, setLimite] = useState(20)
  const r = resultado(itens, mes)
  const prev = previsao(empresa, itens, hoje)
  const extrato = doNegocio(itens).filter(i => ['entrada', 'saida'].includes(i.tipo) && i.data.startsWith(mes)).sort((a, b) => porData(b, a))
  const porId = new Map(itens.map(i => [i.id, i]))
  const contato = id => empresa.contatos.find(c => c.id === id)?.nome
  return <>
    <Topo titulo="Fluxo de caixa" {...{ mes, setMes, hoje, oculto, setOculto }} />
    <Resumo dados={[['Saldo de ' + nomeMes(mes), dinheiro(r.saldo), r.saldo < 0 && 'atraso'], ['Entradas', dinheiro(r.entradas)], ['Saídas', dinheiro(r.saidas)]]} />
    <Atalhos rotulo="Registrar no caixa" itens={[
      ['Entrada', PiArrowDownLeft, () => registrar('entrada')], ['Saída', PiArrowUpRight, () => registrar('saida')],
      ['A receber', PiHandCoins, () => setJanela({ tipo: 'receber' })], ['A pagar', PiReceipt, () => registrar('conta')],
    ]} />
    <div className="em-duas">
      <Grafico dados={historico(itens, mes)} {...{ mes, setMes, oculto, dinheiro }} />
      <Bloco titulo={'Resultado de ' + nomeMes(mes)} detalhe="Pelo que entrou e saiu de verdade">
        <dl className="em-conta">
          <div><dt>Entradas</dt><dd>{dinheiro(r.entradas)}</dd></div>
          {r.linhas.map(([nome, valor]) => <div key={nome}><dt>{nome}</dt><dd>− {dinheiro(valor)}</dd></div>)}
          <div data-total><dt>{r.saldo < 0 ? 'Faltou' : 'Sobrou'}</dt><dd>{dinheiro(Math.abs(r.saldo))}</dd></div>
        </dl>
        {r.margem != null && r.saldo >= 0 && !oculto && <p>De cada R$ 100 que entraram, sobraram R$ {Math.round(r.margem)}. Isso é {porcento(r.margem)} do total.</p>}
      </Bloco>
    </div>
    <Bloco titulo="Próximos 30 dias" detalhe="Com o que já passou do prazo e ainda está em aberto">
      <dl className="em-tres">
        <div><dt>Deve entrar</dt><dd>{dinheiro(prev.entrar)}</dd></div>
        <div><dt>Deve sair</dt><dd>{dinheiro(prev.sair)}</dd></div>
        <div><dt>Diferença</dt><dd data-baixo={prev.saldo < 0 || undefined}>{dinheiro(prev.saldo)}</dd></div>
      </dl>
      {!prev.lista.length && <Vazio>Nada previsto. Use “A receber” e “A pagar” para ver o que vem pela frente.</Vazio>}
      {prev.lista.map(p => {
        const entra = p.sentido === 'entrada'
        const item = entra ? { ...p, tipo: 'entrada', categoria: 'Vendas' } : porId.get(p.id)
        const proxima = entra || !item.cartaoId && p.numero === item.pagas + 1
        return <div className="em-linha" key={p.id + '-' + p.numero}>
          <IconeRegistro item={item} />
          <span><b>{p.nome}</b><small data-atraso={p.atrasada || undefined}>{[p.atrasada ? 'Em atraso, ' + curta(p.data) : curta(p.data), contato(item.contatoId), p.parcelas > 1 && 'parcela ' + p.numero + '/' + p.parcelas].filter(Boolean).join(' · ')}</small></span>
          <strong>{entra ? '+ ' : '− '}{dinheiro(p.valor)}</strong>
          {proxima ? <button type="button" className="fin-link" aria-label={(entra ? 'Anotar recebimento de ' : 'Anotar pagamento de ') + p.nome}
            onClick={() => entra ? setJanela({ tipo: 'baixa', item: p }) : abrir({ acao: 'pagar', item })}>{entra ? 'Recebi' : 'Paguei'}</button> : <i />}
        </div>
      })}
    </Bloco>
    <Bloco titulo="Movimentações" acao={extrato.length > 0 && <button type="button" className="fin-link" onClick={() => exportar(extrato, 'caixa-' + mes)}>Exportar CSV</button>}>
      {!extrato.length && <Vazio>Nenhuma entrada ou saída da empresa em {nomeMes(mes)}.</Vazio>}
      <ListaPorDia registros={extrato} limite={limite} dinheiro={dinheiro} linha={i => <div className="fin-linha" key={i.id}>
        <IconeRegistro item={i} /><div><b>{i.nome}</b><small>{[i.categoria, contato(i.contatoId)].filter(Boolean).join(' · ')}</small></div>
        <b className={i.tipo === 'entrada' ? 'fin-positivo' : ''}>{i.tipo === 'entrada' ? '+ ' : '− '}{dinheiro(i.valor)}</b>
        {i.origem ? <small>{i.tipo === 'entrada' ? 'Recebimento' : 'Pagamento'}</small> : <Acoes item={i} abrir={abrir} />}
      </div>} />
      {extrato.length > limite && <button type="button" className="fin-link" onClick={() => setLimite(limite + 20)}>Mostrar mais</button>}
    </Bloco>
  </>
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
