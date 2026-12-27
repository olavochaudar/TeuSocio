// Abas Categorias e Estatísticas da tela de contas e cartões.
import { useState } from 'react'
import { PiCaretDown, PiCaretRight, PiScales } from 'react-icons/pi'
import { IconeCategoria, IconeRegistro } from './Icones'
import { Numero } from './Numero'
import { curta, deslocar } from './regras/dados'
import { calcular } from './regras/motor'
import { faturasPorMes, gastosPorCategoria, historico } from './regras/panorama'

const MESES = 6
const FATURAS = 4
const nomeDoMes = (mes, formato = 'long') => new Date(mes + '-01T12:00').toLocaleDateString('pt-BR', { month: formato }).replace('.', '')
const soma = lista => lista.reduce((s, i) => s + i.valor, 0)

export function Categorias({ itens, cartoes, mes, mesNome, oculto, exibir }) {
  const [origem, setOrigem] = useState('saidas')
  const [aberta, setAberta] = useState(null)
  const grupos = gastosPorCategoria(itens, mes, origem)
  const total = soma(grupos)
  const antes = soma(gastosPorCategoria(itens, deslocar(mes, -1), origem))
  const diferenca = total - antes
  return <div className="bv">
    <section className="bv-bolso pn-total">
      {cartoes.length > 0 && <div className="co-filtro" role="group" aria-label="O que somar">{[['saidas', 'Saídas'], ['faturas', 'Faturas']].map(([id, texto]) =>
        <button type="button" key={id} aria-pressed={origem === id} onClick={() => { setOrigem(id); setAberta(null) }}>{texto}</button>)}</div>}
      <span>{origem === 'saidas' ? 'Saídas de ' : 'Faturas de '}{mesNome}</span>
      <strong><Numero>{exibir(total)}</Numero></strong>
      {!oculto && antes > 0 && <p>{diferenca === 0 ? 'O mesmo que em ' : <><b>{exibir(Math.abs(diferenca))}</b> {diferenca > 0 ? 'a mais' : 'a menos'} que em </>}{nomeDoMes(deslocar(mes, -1))}.</p>}
      <p>{origem === 'saidas' ? 'O que já saiu, incluindo faturas que você anotou como pagas.' : 'Parcelas do cartão que vencem no mês, pagas ou não.'}</p>
    </section>
    <section className="bv-lista">
      <header><h2>Por categoria</h2></header>
      {!grupos.length && <p className="ct-vazio">{origem === 'saidas' ? 'Nenhuma saída anotada' : 'Nenhuma parcela'} em {mesNome}.</p>}
      <ul className="pn-lista">{grupos.map(g => <li key={g.categoria}>
        <button type="button" className="pn-categoria" aria-expanded={aberta === g.categoria} onClick={() => setAberta(aberta === g.categoria ? null : g.categoria)}>
          <IconeCategoria categoria={g.categoria} />
          <span><b>{g.categoria}</b><small>{oculto ? '••' : Math.round(g.valor / total * 100)}% do total</small></span>
          <strong>{exibir(g.valor)}</strong><PiCaretDown aria-hidden="true" />
          {!oculto && <i aria-hidden="true"><i style={{ width: g.valor / grupos[0].valor * 100 + '%' }} /></i>}
        </button>
        {aberta === g.categoria && <div className="pn-itens">{g.itens.map(i => <div className="tr" key={i.id}>
          <span className="tr-icone"><IconeRegistro item={i.registro} /></span>
          <span><b>{i.nome}</b><small>{curta(i.data)}</small></span><b>{exibir(i.valor)}</b></div>)}</div>}
      </li>)}</ul>
    </section>
  </div>
}

export function Estatisticas({ itens, cartoes, mes, hoje, oculto, exibir, ativos, navegar }) {
  const [escolhido, setEscolhido] = useState(null)
  const meses = historico(itens, mes, MESES)
  const visto = meses.find(m => m.mes === escolhido) || meses.at(-1)
  const maior = Math.max(...meses.flatMap(m => [m.entradas, m.saidas]))
  const comSaida = meses.filter(m => m.saidas > 0)
  const media = comSaida.length ? Math.round(comSaida.reduce((s, m) => s + m.saidas, 0) / comSaida.length) : 0
  const faturas = faturasPorMes(itens, mes, FATURAS)
  const maiorFatura = Math.max(...faturas.map(f => f.valor))
  const liquido = calcular(itens, mes, hoje).liquido
  const altura = v => maior ? v / maior * 100 + '%' : 0
  return <div className="bv pn-estatisticas">
    <section className="pn-quadro">
      <h2>Entradas e saídas</h2>
      <div className="pn-leitura" aria-live="polite">
        <span>{nomeDoMes(visto.mes)} de {visto.mes.slice(0, 4)}</span>
        <dl><div data-serie="entrada"><dt>Entradas</dt><dd>{exibir(visto.entradas)}</dd></div>
          <div data-serie="saida"><dt>Saídas</dt><dd>{exibir(visto.saidas)}</dd></div></dl>
      </div>
      {oculto ? <p className="ct-vazio">Mostre os valores para ver o gráfico.</p>
        : !maior ? <p className="ct-vazio">As entradas e saídas dos últimos {MESES} meses aparecem aqui.</p>
          : <div className="pn-barras" role="group" aria-label={'Últimos ' + MESES + ' meses'}>{meses.map(m =>
            <button type="button" key={m.mes} aria-pressed={m === visto} aria-label={nomeDoMes(m.mes) + ': entradas ' + exibir(m.entradas) + ', saídas ' + exibir(m.saidas)}
              onPointerEnter={e => e.pointerType === 'mouse' && setEscolhido(m.mes)} onFocus={() => setEscolhido(m.mes)} onClick={() => setEscolhido(m.mes)}>
              <span><i data-serie="entrada" style={{ height: altura(m.entradas) }} /><i data-serie="saida" style={{ height: altura(m.saidas) }} /></span>
              <small>{nomeDoMes(m.mes, 'short')}</small></button>)}</div>}
      {media > 0 && <p>Média de <b>{exibir(media)}</b> em saídas{comSaida.length > 1 ? ', nos ' + comSaida.length + ' meses com registro' : ', com 1 mês de registro'}.</p>}
    </section>
    <div className="pn-lado">
      {cartoes.length > 0 && <section className="pn-quadro">
        <h2>Faturas em aberto</h2>
        <ul className="pn-faturas">{faturas.map(f => <li key={f.mes}><span>{nomeDoMes(f.mes)}</span>
          <i aria-hidden="true">{!oculto && f.valor > 0 && <i style={{ width: f.valor / maiorFatura * 100 + '%' }} />}</i><b>{exibir(f.valor)}</b></li>)}</ul>
        <p>Parcelas que ainda faltam pagar, somando todos os cartões.</p>
      </section>}
      {ativos.includes('patrimonio') && <button type="button" className="pn-patrimonio" onClick={() => navegar('patrimonio')}>
        <i aria-hidden="true"><PiScales /></i><span><b>Patrimônio</b><small>Bens menos dívidas</small></span><strong>{exibir(liquido)}</strong><PiCaretRight aria-hidden="true" /></button>}
    </div>
  </div>
}
