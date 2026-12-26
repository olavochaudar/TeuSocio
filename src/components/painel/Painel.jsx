import { Carteira } from './Carteira'
import { Numero } from './Numero'
import { Analise } from './Analise'
import { Extrato } from './Ferramentas'
import { saldoBanco } from './regras/bancos'
import { PiArrowDownLeft, PiArrowRight, PiArrowUpRight, PiBank, PiCalendarBlank, PiClock, PiCreditCard, PiEye, PiEyeSlash, PiPlus, PiScales } from 'react-icons/pi'
import { IconeCategoria, IconeRegistro } from './Icones'
import { Acoes, CardCompromisso, CardLimite, CardMeta } from './Registros'
import { Resumo } from './Resumo'
import { TrocaMes } from './TrocaMes'
import { moeda } from './regras/financas'
import { parcelasDe, restante } from './regras/motor'
import { areas, modulos, tipos, curta, porData } from './regras/dados'

const abas = [['bancos','Contas e cartões',PiBank],['patrimonio','Patrimônio',PiScales]]

export function Painel({automatico,todos,gravar,area,pedido,perfil,ativos,mes,setMes,hoje,filtro,setFiltro,oculto,setOculto,navegar,disponiveis,resumo:r,itens,abrir}) {
  const inicio = area==='inicio'
  const tem = id=>ativos.includes(id)
  const mostra = id=>area===id || inicio && tem(id)
  const mensal = ['bancos','assistente','relatorios','alertas','inicio','movimentos','orcamento'].includes(area)
  const dinheiro = n=>oculto?'••••':moeda(n)
  const padrao = disponiveis.find(k=>tipos[k][1]===area) || disponiveis[0]
  const nome = perfil.nome?.split(' ')[0]
  const especial = ['bancos','assistente','relatorios','alertas'].includes(area)
  const props = {itens,todos,gravar,hoje,mes,filtro,oculto,area,disponiveis,navegar:id=>navegar(tem(id)?id:'perfil'),abrir,ativos,agenda:r.agenda}
  const titulo = inicio ? (nome?'Olá, '+nome+'!':'Visão geral') : modulos[area]
  const mesTexto = new Date(mes+'-01T12:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'})
  const porId = new Map(itens.map(i=>[i.id,i]))
  const buscar = id=>porId.get(id)
  const agenda = r.agenda.filter(p=>tem(tipos[buscar(p.id).tipo][1]) && p.numero===buscar(p.id).pagas+1)
  const extrato = itens.filter(i=>['entrada','saida'].includes(i.tipo)&&i.data.startsWith(mes)).sort((a,b)=>porData(b,a))
  const bens = itens.filter(i=>['ativo','passivo'].includes(i.tipo))
  const compromissos = itens.filter(i=>i.tipo===(area==='dividas'?'divida':'conta'))
    .map(i=>[restante(i)?0:1,parcelasDe(i)[i.pagas]?.data||i.data,i]).sort((a,b)=>a[0]-b[0]||(a[1]<b[1]?-1:a[1]>b[1]?1:0)).map(l=>l[2])
  const pendentes = r.agenda.filter(p=>compromissos.some(i=>i.id===p.id))
  const atrasado = pendentes.filter(p=>p.atrasada).reduce((s,p)=>s+p.valor,0)
  const limites = itens.filter(i=>i.tipo==='limite')
  const metas = itens.filter(i=>i.tipo==='meta')
  const pagar = item=><button className="fin-link" onClick={()=>abrir({acao:'pagar',item})}>Dar baixa</button>
  const acoes = item=><Acoes {...{item,abrir}}/>
  const cabecalho = (texto,id)=><div className="fin-row"><h2>{texto}</h2>{inicio && id && tem(id) &&
    <button className="fin-link" onClick={()=>navegar(id)}>Ver tudo <PiArrowRight/></button>}</div>
  const somar = (lista,ler)=>lista.reduce((s,i)=>s+ler(i),0)
  const usado = i=>somar(extrato.filter(j=>j.tipo==='saida'&&j.area===i.area&&j.categoria===i.categoria),j=>j.valor)
  const vazio = texto=><p className="fin-vazio">{texto}</p>
  function linha(item,sub,valor,extra=acoes(item)) {
    return <div className="fin-linha" key={item.id}>
      <IconeRegistro item={item}/>
      <div><b>{item.nome}</b><small>{sub}</small></div>
      <b className={item.tipo==='entrada'?'fin-positivo':''}>{valor}</b>{extra}
    </div>
  }
  const saldo = <article className="fin-saldo">
    <img src="/icones/moedas.webp" alt=""/>
    <div>Saldo do mês <button aria-label={oculto?'Mostrar valores':'Ocultar valores'} onClick={()=>setOculto(!oculto)}>{oculto?<PiEyeSlash/>:<PiEye/>}</button></div>
    <strong><Numero>{dinheiro(r.saldo)}</Numero></strong>
    <div className="fin-totais">
      <div><span><PiArrowDownLeft/> Entradas</span><b>{dinheiro(r.entradas)}</b></div>
      <div><span><PiArrowUpRight/> Saídas</span><b>{dinheiro(r.saidas)}</b></div>
    </div>
  </article>
  const patrimonio = <article className="fin-card fin-patrimonio">
    {cabecalho('Patrimônio líquido','patrimonio')}
    <strong><Numero>{dinheiro(r.liquido)}</Numero></strong>
    <div className="fin-trilho" style={!r.ativos&&!r.passivos?{background:"#edf3ef"}:undefined}><i style={{width:(r.ativos+r.passivos ? r.ativos/(r.ativos+r.passivos)*100 : 0)+'%'}}/></div>
    <div className="fin-row"><span>Ativos <b>{dinheiro(r.ativos)}</b></span><span>Passivos <b>{dinheiro(r.passivos)}</b></span></div>
  </article>
  const filtros = <div className="fin-filtros">
      <select aria-label="Área financeira" value={filtro} onChange={e=>setFiltro(e.target.value)}>
        <option value="todos">Tudo</option>
        {Object.entries(areas).map(([k,v])=><option value={k} key={k}>{v}</option>)}
      </select>
      {mensal && <TrocaMes {...{mes,setMes,hoje}}/>}
      {(!mostra('movimentos')) && <button className="fin-olho" aria-label={oculto?'Mostrar valores':'Ocultar valores'} onClick={()=>setOculto(!oculto)}>{oculto?<PiEyeSlash/>:<PiEye/>}<span>{oculto?'Mostrar':'Ocultar'} valores</span></button>}
    </div>
  return <>
    <div className="fin-row fin-top">
      <div><h1>{titulo}</h1></div>
      {!especial && <button className="fin-btn" onClick={()=>abrir({tipo:padrao})}><PiPlus/><span>Novo registro</span></button>}
    </div>
    {abas.some(([id])=>id===area) && <nav className="fin-abas" aria-label="Carteira">{abas.filter(([id])=>tem(id)).map(([id,texto,Icone])=>
      <button key={id} aria-current={id===area?'page':undefined} onClick={()=>navegar(id)}><Icone/>{texto}</button>)}</nav>}
    {area!=='assistente' && filtros}
    {especial && (area==='bancos' ? <Carteira key={pedido} pedido={pedido} {...props}/> : <Analise key={area} {...props}/>)}
    {area==='assistente' && <div className="as-periodo"><span>Respostas sobre</span>{filtros}</div>}
    <div className="fin-grid">
      {mostra('movimentos') && saldo}
      {mostra('patrimonio') && patrimonio}
      {inicio && (tem('dividas') || tem('contas')) && <div className="fin-indicadores">
        {[[PiCalendarBlank,'A pagar no mês',r.pendente],[PiClock,'Em atraso hoje',r.vencidos],[PiCreditCard,'Dívidas parceladas',r.dividas]].filter((_,i)=>i!==2 || tem('dividas')).map(([Icone,texto,n])=>
          <div key={texto}><Icone/><div><small>{texto}</small><b>{dinheiro(n)}</b></div></div>)}
      </div>}
      {inicio && (tem('dividas')||tem('contas')) && <article className="fin-card">
        {cabecalho('Próximos vencimentos')}
        {!agenda.length && vazio('Nenhum pagamento pendente nas ferramentas visíveis.')}
        {agenda.slice(0,4).map(p=>linha(buscar(p.id),(p.atrasada?'Em atraso · ':'')+curta(p.data)+(p.parcelas>1?' · '+p.numero+'/'+p.parcelas:''),dinheiro(p.valor),pagar(buscar(p.id))))}
      </article>}
      {mostra('movimentos') && <article className="fin-card">
        {cabecalho('Gastos do mês','movimentos')}
        {!r.gastos.length && vazio('As saídas deste mês aparecerão por categoria aqui.')}
        {r.gastos.slice(0,inicio?5:undefined).map(g=><div key={g.categoria} className="fin-barra fin-gasto">
          <IconeCategoria categoria={g.categoria}/>
          <div className="fin-row"><span>{g.categoria}</span><b>{dinheiro(g.valor)}</b></div>
          <progress aria-label={g.categoria} value={g.valor} max={r.saidas}/>
        </div>)}
      </article>}
      {mostra('movimentos') && <article className="fin-card fin-wide">
        {cabecalho('Movimentações','movimentos')}
        <Extrato key={filtro} {...{palavras:automatico?.palavras,extrato,todos,gravar,filtro,mes,oculto,ativos,setMes}}
          linha={(i,banco)=>linha(i,[areas[i.area],banco,i.categoria].filter(Boolean).join(' · '),
            (i.tipo==='entrada'?'+ ':'− ')+dinheiro(i.valor),i.origem?<small>Pagamento</small>:acoes(i))}/>
      </article>}
      {area==='patrimonio' && <>
        <article className="fin-card"><h2>Como ler seu patrimônio</h2>
          <p>O saldo das contas bancárias já entra no cálculo. Não repita esse valor nos ativos. O cálculo desconta os passivos cadastrados, as contas abertas e as parcelas que faltam. O fluxo mensal e as metas não são somados aos bens.</p>
          <p>Contas e parcelas em aberto: <b>{dinheiro(r.agenda.reduce((s,i)=>s+i.valor,0))}</b></p>
        </article>
        {itens.some(i=>['banco','investimento'].includes(i.tipo)) && <article className="fin-card fin-wide">
          <h2>Saldos incluídos automaticamente</h2>
          {itens.filter(i=>['banco','investimento'].includes(i.tipo)).map(i=>linha(i,areas[i.area],dinheiro(i.tipo==='banco'?saldoBanco(i,itens):i.valor),i.tipo==='banco'?null:acoes(i)))}
        </article>}
        {['ativo','passivo'].map(t=><article key={t} className="fin-card">
          <div className="fin-row"><h2>{t==='ativo'?'Meus ativos':'Outros passivos'}</h2><button className="fin-link" onClick={()=>abrir({tipo:t})}><PiPlus/> Adicionar</button></div>
          {!bens.some(i=>i.tipo===t) && vazio(t==='ativo'?'Inclua veículos, imóveis, equipamentos e dinheiro aplicado.':'Inclua obrigações ainda não registradas em contas ou parcelas.')}
          {bens.filter(i=>i.tipo===t).map(i=>linha(i,areas[i.area],dinheiro(i.valor)))}
        </article>)}
      </>}
      {['dividas','contas'].includes(area) && <>
        {compromissos.length ? <Resumo dados={[['Total em aberto',dinheiro(somar(compromissos,restante))],
          ['Vence em '+mesTexto.split(' ')[0],dinheiro(somar(pendentes.filter(p=>p.data.startsWith(mes)),p=>p.valor))],
          ['Em atraso',dinheiro(atrasado),atrasado>0&&'atraso']]}/>
          : <article className="fin-card fin-wide"><p>Use Novo registro para cadastrar o primeiro compromisso.</p></article>}
        <div className="rg-grade">{compromissos.map(i=><CardCompromisso key={i.id} item={i} {...{hoje,dinheiro,abrir}}
          verCartao={tem('cartoes')?()=>navegar('cartoes'):null}
          estornavel={!i.cartaoId && itens.some(j=>j.origem===i.id)}/>)}</div>
      </>}
      {mostra('orcamento') && limites.length>0 && <Resumo dados={[['Já usado',dinheiro(somar(limites,usado))],['Limites do mês',dinheiro(somar(limites,i=>i.valor))],['Acima do limite',limites.filter(i=>usado(i)>i.valor).length+' de '+limites.length]]}/>}
      {mostra('orcamento') && (limites.length
        ? <div className="rg-grade">{limites.map(i=><CardLimite key={i.id} item={i} {...{dinheiro,abrir}}
          usado={usado(i)}/>)}</div>
        : <article className="fin-card">{cabecalho('Limites mensais','orcamento')}{vazio('Defina um teto para acompanhar os gastos de cada categoria.')}</article>)}
      {mostra('metas') && metas.length>0 && <Resumo dados={[['Guardado em metas',dinheiro(somar(metas,i=>i.valor))],['Falta guardar',dinheiro(somar(metas,i=>Math.max(0,i.alvo-i.valor)))],['Alcançadas',metas.filter(i=>i.valor>=i.alvo).length+' de '+metas.length]]}/>}
      {mostra('metas') && (metas.length
        ? <div className="rg-grade">{metas.map(i=><CardMeta key={i.id} item={i} {...{hoje,dinheiro,abrir}}/>)}</div>
        : <article className="fin-card"><div className="fin-comeco"><img src="/img/cards/futuro.webp" alt="" width="400" height="400"/><p>Cadastre um objetivo e atualize o valor guardado a cada depósito.</p></div></article>)}
    </div>
  </>
}
