import { useState } from 'react'
import { PiArrowsClockwise } from 'react-icons/pi'
import { CampoValor, Opcoes } from './Campos'
import { curta } from './regras/dados'
import { moeda, valorEmCentavos } from './regras/financas'
import { taxas } from './regras/mercado'
import { lerPercentual, simular } from './regras/simulador'
import './estilos/Mercado.css'

const numero = (v,casas=2) => v.toLocaleString('pt-BR',{minimumFractionDigits:casas,maximumFractionDigits:casas})
const variacao = (v,base) => { const n=(v/base-1)*100; return (n>0?'+':'')+numero(n)+'%' }

export function Moedas({ series: s, falhas, buscando, buscar }) {
  return <section className="fin-card mk-moedas" aria-label="Cotação das moedas">
    <div className="fin-row"><h2>Dólar e euro</h2>
      <button className="fin-link" disabled={buscando} onClick={buscar}><PiArrowsClockwise/>{buscando?'Atualizando…':'Atualizar'}</button></div>
    <Cotacao nome="Dólar" pontos={s.dolar} buscando={buscando}/>
    <Cotacao nome="Euro" pontos={s.euro} buscando={buscando}/>
    {!!falhas.length && !buscando && <p role="alert">Não consegui atualizar tudo no Banco Central agora. {Object.keys(s).length?'Os valores que aparecem são os últimos recebidos, com a data ao lado.':'Confira sua internet e toque em Atualizar.'}</p>}
    <small>Fonte: Banco Central, cotação PTAX de venda. Sai uma vez por dia útil e serve de referência: banco e casa de câmbio cobram outro valor.</small>
  </section>
}

function Cotacao({ nome, pontos, buscando }) {
  if (!pontos) return <div className="mk-cotacao"><b>{nome}</b>{buscando?<div className="esqueleto" role="status" aria-label={'Buscando a cotação: '+nome}/>:<p>Cotação indisponível no momento.</p>}</div>
  const atual = pontos.at(-1)
  const anterior = pontos.at(-2)
  const valores = pontos.map(p=>p.valor)
  const menor = Math.min(...valores)
  const maior = Math.max(...valores)
  const linha = pontos.map((p,i)=>(pontos.length>1?i/(pontos.length-1)*300:0).toFixed(1)+','+(68-(maior>menor?(p.valor-menor)/(maior-menor):.5)*60).toFixed(1)).join(' ')
  return <div className="mk-cotacao">
    <div className="fin-row">
      <div><small>{nome}, {curta(atual.data)}</small><strong>R$ {numero(atual.valor,4)}</strong></div>
      {anterior && <small>{variacao(atual.valor,anterior.valor)}<br/>desde {curta(anterior.data)}</small>}
    </div>
    {pontos.length>1 && <>
      <svg className="mk-linha" viewBox="0 0 300 72" preserveAspectRatio="none" role="img"
        aria-label={nome+' de '+curta(pontos[0].data)+' a '+curta(atual.data)+': menor R$ '+numero(menor,4)+', maior R$ '+numero(maior,4)}>
        <polygon points={'0,72 '+linha+' 300,72'}/><polyline points={linha}/></svg>
      <small>Desde {curta(pontos[0].data)}: menor R$ {numero(menor)}, maior R$ {numero(maior)}</small>
    </>}
  </div>
}

const nomes = { poupanca:'Poupança', tesouro:'Tesouro Selic', cdb:'CDB', letra:'LCI ou LCA' }
const riscos = {
  poupanca:'Coberta pelo FGC até R$ 250 mil por CPF em cada instituição. Pode sacar quando quiser, mas só rende na data de aniversário do depósito.',
  tesouro:'Quem paga é o governo federal, sem FGC. Pode vender antes do prazo pelo preço do dia, que varia pouco neste título.',
  cdb:'Risco do banco que emite, com cobertura do FGC até R$ 250 mil por CPF em cada instituição. Veja se permite resgate antes do prazo.',
  letra:'Risco do banco que emite, com cobertura do FGC até R$ 250 mil por CPF em cada instituição. O dinheiro costuma ficar preso por um prazo mínimo.',
}
const prazos = [[6,'6 meses'],[12,'1 ano'],[24,'2 anos'],[36,'3 anos'],[60,'5 anos']]

export function Comparador({ hoje, series:s, buscando }) {
  const [texto,setTexto] = useState('1.000,00')
  const [meses,setMeses] = useState(12)
  const [cdb,setCdb] = useState('100')
  const [letra,setLetra] = useState('90')
  const valor = valorEmCentavos(texto)
  const pCdb = lerPercentual(cdb)
  const pLetra = lerPercentual(letra)
  const prontas = taxas.every(k=>s[k])
  const ultima = k => s[k].at(-1)
  const erro = !valor || valor>99999999999 ? 'Digite um valor positivo em reais, como 1.000,00.' :
    !pCdb || !pLetra ? 'Digite o rendimento em % do CDI, de 1 a 200.' : ''
  const r = prontas && !erro ? simular({valor,meses,hoje,cdb:pCdb,letra:pLetra,
    taxas:Object.fromEntries(taxas.map(k=>[k,ultima(k).valor]))}) : null
  const maiorGanho = r ? Math.max(...r.opcoes.map(o=>o.ganho),1) : 1
  return <section className="fin-card mk-comparador" aria-labelledby="mk-titulo">
    <header className="mk-abre"><div><h2 id="mk-titulo">Comparar investimentos</h2>
      <p>Veja quanto sobraria em cada opção, já com imposto. É uma simulação para aprender, não uma recomendação de investimento.</p></div>
      <img src="/img/investir/moedas.webp" alt="" width="520" height="520" loading="lazy"/></header>
    {!prontas ? <p>{buscando?'Buscando as taxas de hoje…':'As taxas do Banco Central não carregaram. Toque em Atualizar, no quadro do dólar e do euro.'}</p> : <>
      <div className="mk-duas"><div className="fin-form mk-campos">
        <CampoValor rotulo="Quanto você aplicaria" value={texto} onChange={e=>setTexto(e.target.value)}/>
        <Opcoes legenda="Por quanto tempo" nome="mk-prazo" valor={meses} mudar={setMeses} opcoes={prazos}/>
        <div className="cp-par">
          <label>CDB, % do CDI<input inputMode="decimal" maxLength={6} value={cdb} onChange={e=>setCdb(e.target.value)}/></label>
          <label>LCI ou LCA, % do CDI<input inputMode="decimal" maxLength={6} value={letra} onChange={e=>setLetra(e.target.value)}/></label>
        </div>
        <small>100% e 90% são só exemplos. Troque pelo que o seu banco oferece.</small>
        {erro && <p role="alert">{erro}</p>}
      </div>
      {r && <div className="mk-resultado">
        <h3>Do maior para o menor valor final</h3>
        <ul className="mk-lista">{r.opcoes.map(o=><li key={o.id}>
          <div className="fin-row"><b>{nomes[o.id]}</b><b>{moeda(o.liquido)}</b></div>
          <div className="mk-barra" aria-hidden="true"><i style={{width:Math.max(0,o.ganho)/maiorGanho*100+'%'}}/></div>
          <small>Ganho de {moeda(o.ganho)} · {o.aliquota?'imposto de '+numero(o.aliquota*100,1)+'% sobre o rendimento ('+moeda(o.imposto)+')':o.id==='letra'?'sem imposto de renda se emitida até 31/12/2026':'sem imposto de renda'}{o.custo>0 && ' · custódia de '+moeda(o.custo)}</small>
          <small>{riscos[o.id]}</small>
          {o.acimaFgc && <small className="mk-aviso">O valor final passa do limite do FGC em uma única instituição.</small>}
        </li>)}</ul>
        <p>Para acompanhar a inflação, {moeda(valor)} precisaria virar {moeda(r.inflacao)} nesse prazo.</p>
      </div>}</div>
      <details>
        <summary>Como a conta é feita</summary>
        <p>Taxas do Banco Central: meta da Selic {numero(ultima('meta').valor)}% ao ano ({curta(ultima('meta').data)}), Selic efetiva {numero(ultima('selic').valor)}% ao ano ({curta(ultima('selic').data)}), CDI {numero(ultima('cdi').valor)}% ao ano ({curta(ultima('cdi').data)}), poupança {numero(ultima('poupanca').valor,4)}% ao mês ({curta(ultima('poupanca').data)}) e IPCA de {numero(ultima('ipca').valor)}% em 12 meses (mês {ultima('ipca').data.slice(5,7)}/{ultima('ipca').data.slice(0,4)}).</p>
        <p>A conta supõe que essas taxas fiquem iguais até o fim do prazo. Na vida real elas mudam, então o resultado também muda.</p>
        <p>Imposto para pessoa física. CDB e Tesouro pagam de 22,5% a 15% sobre o rendimento, conforme o prazo. LCI e LCA emitidas até 31/12/2026 são isentas; as emitidas a partir de 01/01/2027 pagam 5%. Empresas seguem outras regras.</p>
        <p>O Tesouro Selic inclui a custódia da B3, de 0,20% ao ano sobre o que passa de R$ 10 mil, em valor aproximado. Taxas de corretora e a diferença entre preço de compra e venda não entram.</p>
        <p>Dólar, euro e ações ficam fora porque não têm rendimento combinado: o preço futuro não dá para calcular.</p>
      </details>
    </>}
  </section>
}
