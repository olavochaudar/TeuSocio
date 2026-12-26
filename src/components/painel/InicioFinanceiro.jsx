import { useState } from 'react'
import {
  PiArrowsDownUp, PiBank, PiBell, PiBellFill, PiCalendarBlank, PiCalendarDots, PiCaretRight, PiChatCircleDots, PiCheckCircleFill, PiEye,
  PiEyeSlash, PiPlus,
} from 'react-icons/pi'
import { tipos, curta, porData } from './regras/dados'
import { moeda } from './regras/financas'
import { IconeRegistro, Selo } from './Icones'
import './estilos/Noite.css'
import { Numero } from './Numero'
import { Atalhos } from './Atalhos'
import { TrocaMes } from './TrocaMes'
import { ParaOndeFoi, SeuDinheiro } from './Resumos'

export function InicioFinanceiro({perfil,ativos,mes,setMes,hoje,filtro,setFiltro,oculto,setOculto,navegar,disponiveis,resumo:r,avisos,itens,abrir}) {
  const [aba,setAba] = useState('agenda')
  const tem = id=>ativos.includes(id)
  const dinheiro = n=>oculto?'••••':moeda(n)
  const nome = perfil.nome?.trim().split(' ')[0]
  const primeiro = new Date(mes+'-01T12:00')
  const mesNome = primeiro.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})
  const origem = new Map(itens.map(i=>[i.id,i]))
  const compromissos = r.agenda.filter(p=>(origem.get(p.id).cartaoId ? tem('cartoes') || tem('dividas') : tem(tipos[origem.get(p.id).tipo][1])))
  const pendentes = compromissos.filter(p=>p.numero===origem.get(p.id).pagas+1)
  const movimentos = tem('movimentos') ? itens.filter(i=>['entrada','saida'].includes(i.tipo)&&i.data.startsWith(mes)).sort((a,b)=>porData(b,a)) : []
  const verAgenda = tem('dividas') || tem('contas') || tem('cartoes')
  const modo = !verAgenda?'extrato':!tem('movimentos')?'agenda':aba
  const lista = modo==='agenda'?pendentes:movimentos
  const novidades = pendentes.filter(p=>p.atrasada||p.data===hoje)
  const [expandido,expandir] = useState(false)
  function trocar(id){
    setAba(id)
    expandir(false)
  }
  function focarAgenda(){
    trocar('agenda')
    document.getElementById('resumo-agenda')?.scrollIntoView({block:'center'})
  }
  function novo(){abrir({tipo:disponiveis.includes('saida')?'saida':disponiveis[0]})}
  const metas = itens.filter(i=>i.tipo==='meta').reduce((s,i)=>s+i.valor,0)
  const aPagar = compromissos.filter(p=>p.data.startsWith(mes)).reduce((s,p)=>s+p.valor,0)
  const sobra = r.saldo-aPagar
  const comFluxo = tem('movimentos') && verAgenda && r.entradas>0
  // Um aviso só, com o nome da conta quando é uma, e o próximo vencimento quando está tudo em dia.
  const [urgente] = novidades
  const proximo = pendentes[0]
  const aviso = novidades.length>1 ? [novidades.length+' contas pedem atenção','Somam '+dinheiro(novidades.reduce((s,p)=>s+p.valor,0))+'. A mais antiga é '+urgente.nome+'.']
    : urgente ? [urgente.nome+(urgente.atrasada?' está em atraso':' vence hoje'),dinheiro(urgente.valor)+(urgente.atrasada?' desde '+curta(urgente.data).replace(/\.$/,''):'')+'. Já pagou? Toque para anotar.']
    : ['Tudo em dia',proximo?'Próximo: '+proximo.nome+', '+dinheiro(proximo.valor)+', em '+curta(proximo.data):'Nenhuma conta em aberto']
  function abrirParcela(p){
    const item = origem.get(p.id)
    if(item.cartaoId) navegar(tem('cartoes')?'cartoes':'dividas')
    else abrir({acao:'pagar',item})
  }
  return <div className="noite">
    <div className="n-top">
      <div><h1>{nome?'Olá, '+nome:'Visão geral'}</h1><small>Resumo do seu mês</small></div>
      <div className="fin-filtros">
        <select aria-label="Área financeira" value={filtro} onChange={e=>setFiltro(e.target.value)}>
          <option value="todos">Tudo</option><option value="pessoal">Pessoal</option><option value="negocio">Negócio</option>
        </select>
        <TrocaMes {...{mes,setMes,hoje}}/>
        <button className="fin-olho" aria-label={oculto?'Mostrar valores':'Ocultar valores'} onClick={()=>setOculto(!oculto)}>{oculto?<PiEyeSlash/>:<PiEye/>}</button>
      </div>
    </div>
    <section className="n-heroi" aria-label="Resumo do mês">
    <img className="n-moedas" src="/icones/moedas.webp" alt=""/>
    <div className="n-cartao" aria-hidden="true"><img src="/img/logoteusocio.webp" alt="" width="3256" height="920"/><span>{mesNome}</span></div>
    <div className="n-balance">
      <div><span>{tem('movimentos')?'Saldo do mês':tem('patrimonio')?'Patrimônio líquido':verAgenda?'A pagar no mês':'Guardado em metas'}</span>
        <strong><Numero>{dinheiro(tem('movimentos')?r.saldo:tem('patrimonio')?r.liquido:verAgenda?r.pendente:metas)}</Numero></strong>
        {comFluxo && aPagar>0 && <p className="n-sobra">{sobra>=0?<>Pagando o que falta, sobram <b>{dinheiro(sobra)}</b></>:<>Faltam <b>{dinheiro(-sobra)}</b> para pagar tudo</>}</p>}
      </div>
      {disponiveis.length>0 ? <button className="n-add" aria-label="Novo registro" onClick={novo}><PiPlus/><span>Novo registro</span></button> : <button className="n-add" onClick={()=>navegar(tem('bancos')?'bancos':'cartoes')}>Abrir carteira</button>}
    </div>
    {(tem('movimentos')||verAgenda) && <div className="n-stats">
          {tem('movimentos') && <><div><span>Entradas</span><b>{dinheiro(r.entradas)}</b></div><div><span>Saídas</span><b>{dinheiro(r.saidas)}</b></div></>}
          {verAgenda && <div className="n-due"><span>A pagar</span><b>{dinheiro(aPagar)}</b></div>}
          {comFluxo && !oculto && <p className="n-fluxo" aria-hidden="true"><span style={{flexGrow:r.saidas}}/><span style={{flexGrow:aPagar}}/>{sobra>0&&<span style={{flexGrow:sobra}}/>}</p>}
        </div>}
    </section>
    <Atalhos celular rotulo="Atalhos" itens={[
      disponiveis.length>0 && ['Registrar',PiPlus,novo],
      tem('assistente') && ['Perguntar',PiChatCircleDots,()=>navegar('assistente')],
      tem('bancos') && ['Carteira',PiBank,()=>navegar('bancos')],
      tem('alertas') && ['Alertas',PiBell,()=>navegar('alertas'),avisos.length],
    ]}/>
    {(tem('assistente')||tem('alertas')) && <div className="ft-atalhos">
      {tem('assistente')&&<button onClick={()=>navegar('assistente')}><PiChatCircleDots/> Perguntar ao Sócio</button>}
      {tem('alertas')&&<button onClick={()=>navegar('alertas')}><PiBell/> Alertas ({avisos.length})</button>}
    </div>}
    {verAgenda && <button className="n-alert" onClick={()=>novidades.length===1?abrirParcela(urgente):focarAgenda()}>
      <Selo icone={novidades.length?PiBellFill:PiCheckCircleFill} tom={urgente?.atrasada?'rosa':urgente?'ambar':'verde'}/><div><b>{aviso[0]}</b>
      <small>{aviso[1]}</small></div><PiCaretRight/>
    </button>}
    <div className="n-body">
      {(verAgenda||tem('movimentos')) &&
      <section className="n-list" id="resumo-agenda">
        <div className="n-row">
          <div className="n-tabs">
            {verAgenda&&<button aria-pressed={modo==='agenda'} onClick={()=>trocar('agenda')}><PiCalendarBlank/>Vencimentos</button>}
            {tem('movimentos')&&<button aria-pressed={modo==='extrato'} onClick={()=>trocar('extrato')}><PiArrowsDownUp/>Extrato</button>}
          </div>
        </div>
        {!lista.length && <div className="n-empty"><PiCalendarBlank/><p>{modo==='agenda'?'Nenhuma conta em aberto.':'Nenhum lançamento neste mês.'}</p></div>}
        {lista.slice(0,expandido?undefined:5).map(i=>{
          const item=origem.get(i.id)
          const alvo = item.cartaoId ? (tem('cartoes')?'cartoes':'dividas') : i.numero ? tipos[item.tipo][1] : 'movimentos'
          return <button className="n-event" key={i.id+'-'+i.numero}
            onClick={()=>!item.cartaoId && i.numero && i.numero===item.pagas+1?abrir({acao:'pagar',item}):navegar(alvo)}>
            <IconeRegistro item={item}/>
            <div><b>{i.nome}</b><small className={i.atrasada?'n-late':''}>{i.atrasada?'Em atraso, ':''}{curta(i.data)}{i.parcelas>1?', parcela '+i.numero+'/'+i.parcelas:''}</small></div>
            <b>{i.tipo==='entrada'?'+ ':i.tipo==='saida'?'− ':''}{dinheiro(i.valor)}</b><PiCaretRight/>
          </button>
        })}
        <div className="n-pe">
          {lista.length>5 && <button className="n-more" onClick={()=>expandir(!expandido)}>{expandido?'Mostrar menos':'Ver todos ('+lista.length+')'}</button>}
          {tem('agenda') && <button className="n-more" onClick={()=>navegar('agenda')}><PiCalendarDots/>Ver no calendário</button>}
        </div>
      </section>}
      <SeuDinheiro {...{itens,mes,tem,dinheiro,navegar}} resumo={r}/>
      {tem('movimentos') && <ParaOndeFoi {...{oculto,dinheiro,navegar}} gastos={r.gastos} mesNome={primeiro.toLocaleDateString('pt-BR',{month:'long'})}/>}
    </div>
  </div>
}
