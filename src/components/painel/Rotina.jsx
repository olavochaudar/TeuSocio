import { useState } from 'react'
import { PiCalendarDots, PiCaretRight, PiCheck, PiCheckSquare, PiClock, PiEye, PiEyeSlash, PiPencilSimple, PiPlus, PiSlidersHorizontal, PiTrash } from 'react-icons/pi'
import { iso, modulos } from './regras/dados'
import { moeda, valorEmCentavos } from './regras/financas'
import { Calendario } from './Calendario'
import { IconeRegistro } from './Icones'
import { calcular } from './regras/motor'
import './estilos/Rotina.css'

const data = dia => new Date(dia+'T12:00')
const formatar = (dia, formato) => data(dia).toLocaleDateString('pt-BR',formato)
const curto = dia => formatar(dia,{day:'numeric',month:'short'})
const total = lista => lista.reduce((s,i)=>s+i.valor,0)
const ordem = (a,b) => (a.data+a.hora).localeCompare(b.data+b.hora)
const views = [['agenda','Calendário',PiCalendarDots],['tarefas','Tarefas',PiCheckSquare],['planejador','Planejar',PiSlidersHorizontal]]

export function Rotina(props) {
  const {area,ativos,navegar,filtro,setFiltro,oculto,setOculto,rotina,salvarRotina,hoje} = props
  const [erro,setErro] = useState('')
  function salvar(campos) {
    const msg = salvarRotina({...rotina,...campos})
    setErro(msg)
    return !msg
  }
  const reais = n => oculto ? '••••' : moeda(n)
  return <div className="rd">
    <header className="rd-row"><div><small>Dia a dia</small><h1>{modulos[area]}</h1></div>
      <div className="rd-actions">
        <select aria-label="Perfil do dia a dia" value={filtro} onChange={e=>setFiltro(e.target.value)}>
          <option value="todos">Tudo</option><option value="pessoal">Pessoal</option><option value="negocio">Negócio</option>
        </select>
        {area!=='tarefas' && <button className="fin-olho" onClick={()=>setOculto(!oculto)}>{oculto?<PiEyeSlash aria-hidden="true"/>:<PiEye aria-hidden="true"/>}<span>{oculto?'Mostrar':'Ocultar'} valores</span></button>}
      </div>
    </header>
    <nav aria-label="Dia a dia">{views.filter(([id])=>ativos.includes(id)).map(([id,texto,Icone])=>
      <button key={id} aria-current={id===area?'page':undefined} onClick={()=>navegar(id)}><Icone/>{texto}</button>)}</nav>
    {erro && <p role="alert">{erro}</p>}
    {area==='planejador' ? <Plano key={filtro+hoje} {...props} salvar={salvar} reais={reais}/> :
      <Agenda key={filtro} {...props} salvar={salvar} reais={reais}/>}
  </div>
}

function Agenda({area,mes,setMes,hoje,filtro,resumo,rotina,salvar,reais,ativos,navegar,itens,oculto,abrir,disponiveis}) {
  const [dia,setDia] = useState(hoje.startsWith(mes)?hoje:mes+'-01')
  const [estado,setEstado] = useState('Pendentes')
  const [edicao,editar] = useState(null)
  const [remover,confirmar] = useState(null)
  const todas = rotina.tarefas || []
  const tarefas = todas.filter(t=>filtro==='todos'||t.area===filtro).sort(ordem)
  const agenda = area==='agenda'
  const contas = resumo.agenda.filter(c=>c.data===dia)
  const movimentos = agenda ? itens.filter(i=>['entrada','saida'].includes(i.tipo)&&i.data===dia) : []
  const porId = new Map(agenda ? itens.map(i=>[i.id,i]) : [])
  const novoTipo = dia>hoje && disponiveis.includes('conta') ? 'conta' : disponiveis[0]
  const visiveis = tarefas.filter(t=>agenda?t.data===dia:
    estado==='Concluídas'?t.feita:!t.feita && (estado==='Pendentes'||(estado==='Hoje'?t.data===hoje:t.data<hoje)))
  function selecionar(d) {
    setDia(d)
    setMes(d.slice(0,7))
    editar(null)
    confirmar(null)
  }
  function criar(e) {
    e.preventDefault()
    const campos = Object.fromEntries(new FormData(e.currentTarget))
    const nome = campos.nome.trim()
    if (!nome) return
    const novas = Array.from({length:Number(campos.vezes||1)},(_,i)=>{
      const d = data(campos.data)
      d.setDate(d.getDate()+i*Number(campos.intervalo||0))
      return {id:edicao.id || crypto.randomUUID(),nome,data:iso(d),hora:campos.hora,area:campos.area,feita:!!edicao.feita}
    })
    if(salvar({tarefas:[...todas.filter(t=>t.id!==edicao.id),...novas]})){
      selecionar(campos.data)
      setEstado(edicao.feita?'Concluídas':'Pendentes')
    }
  }
  return <div className={agenda?'rd-grid':'rd-single'}>
    {agenda && <Calendario {...{mes,hoje,dia,selecionar,itens,tarefas,resumo,oculto}} agenda={resumo.agenda}/>}
    <section className="rd-box">
      <div className="rd-row"><h2>{agenda?formatar(dia,{weekday:'short',day:'numeric',month:'short'}):'Minha lista'}</h2>
        <div className="rd-actions">
          {agenda && novoTipo && <button className="fin-btn" onClick={()=>abrir({tipo:novoTipo,data:dia})}><PiPlus/>Registrar</button>}
          <button className={agenda?'fin-link':'fin-btn'} onClick={()=>editar({data:agenda?dia:hoje})}><PiPlus/>Nova tarefa</button></div></div>
      {!agenda && <nav>{['Pendentes','Hoje','Atrasadas','Concluídas'].map(s=><button key={s} aria-pressed={estado===s} onClick={()=>setEstado(s)}>{s}</button>)}</nav>}
      {edicao && <form key={edicao.id||'nova'} onSubmit={criar}>
        <label>Tarefa<input name="nome" required pattern=".*\S.*" maxLength="100" placeholder="Ex. Conferir a fatura" defaultValue={edicao.nome}/></label>
        <div className="rd-pair"><label>Data<input type="date" name="data" required min="1900-01-01" max="9998-12-31" defaultValue={edicao.data}/></label>
          <label>Hora opcional<input type="time" name="hora" defaultValue={edicao.hora}/></label></div>
        <label>Área<select name="area" defaultValue={edicao.area||filtro}>
          {filtro!=='negocio'&&<option value="pessoal">Pessoal</option>}{filtro!=='pessoal'&&<option value="negocio">Negócio</option>}
        </select></label>
        {!edicao.id && <div className="rd-pair"><label>Frequência<select name="intervalo"><option value="1">Diária</option><option value="7">Semanal</option></select></label>
          <label>Ocorrências<input type="number" name="vezes" defaultValue="1" min="1" max="52" required/></label></div>}
        <div className="rd-actions"><button className="fin-btn">Salvar tarefa</button><button type="button" onClick={()=>editar(null)}>Cancelar</button></div>
      </form>}
      {agenda && contas.map(c=><div className="rd-item" key={c.id+'-'+c.numero}><IconeRegistro item={porId.get(c.id)}/>
        <div>{c.nome}<small>{c.atrasada?'Em atraso':'A pagar'}{c.parcelas>1?' · '+c.numero+'/'+c.parcelas:''}</small></div><b>{reais(c.valor)}</b>
        {!porId.get(c.id).cartaoId && c.numero===porId.get(c.id).pagas+1 && <button className="fin-link" aria-label={'Dar baixa em '+c.nome} onClick={()=>abrir({acao:'pagar',item:porId.get(c.id)})}>Dar baixa</button>}</div>)}
      {movimentos.map(i=><div className="rd-item" key={i.id}><IconeRegistro item={i}/>
        <div>{i.nome}<small>{i.categoria}{i.automatico&&' · Automático'}</small></div><b className={i.tipo==='entrada'?'fin-positivo':''}>{i.tipo==='entrada'?'+ ':'− '}{reais(i.valor)}</b></div>)}
      {visiveis.map(t=><div className="rd-item" key={t.id}>
        <button className="rd-check" aria-label={(t.feita?'Reabrir ':'Concluir ')+t.nome} aria-pressed={t.feita}
          onClick={()=>salvar({tarefas:todas.map(v=>v.id===t.id?{...v,feita:!v.feita}:v)})}>{t.feita&&<PiCheck/>}</button>
        <div>{t.feita?<del>{t.nome}</del>:t.nome}<small>{t.area==='pessoal'?'Pessoal':'Negócio'} · {curto(t.data)} {t.hora}
          {!t.feita&&t.data<hoje&&' · Atrasada'}</small></div>
        {remover===t.id?<><button onClick={()=>{if(salvar({tarefas:todas.filter(v=>v.id!==t.id)}))editar(null)}}>Excluir</button>
          <button onClick={()=>confirmar(null)}>Voltar</button></>:<>
          <button aria-label={'Editar '+t.nome} onClick={()=>editar(t)}><PiPencilSimple/></button>
          <button aria-label={'Excluir '+t.nome} onClick={()=>confirmar(t.id)}><PiTrash/></button></>}
      </div>)}
      {!visiveis.length&&(!agenda||!contas.length&&!movimentos.length)&&!edicao&&<div className="rd-empty"><PiClock/><p>{agenda?'Dia livre. Nada registrado nesta data.':'Nenhuma tarefa nesta lista.'}</p></div>}
      {agenda&&ativos.includes('planejador')&&<button onClick={()=>navegar('planejador')}>Quanto posso gastar hoje? <PiCaretRight/></button>}
    </section>
  </div>
}

function ler(v) {
  return /^0+(,0{1,2})?$/.test(v.trim()) ? 0 : valorEmCentavos(v)
}

function Plano({hoje,itens,rotina,salvar,filtro,reais,oculto}) {
  const mes = hoje.slice(0,7)
  const chave = mes+filtro
  const {saldo,agenda,gastos} = calcular(itens,mes,hoje)
  const [plano,setPlano] = useState(rotina.planos?.[chave] || {base:'',reserva:'',taxa:10})
  const [categoria,setCategoria] = useState(gastos[0]?.categoria || '')
  const mudar = campos=>setPlano({...plano,...campos})
  const dias = new Date(data(hoje).getFullYear(),data(hoje).getMonth()+1,0).getDate()-data(hoje).getDate()+1
  const contas = total(agenda.filter(c=>c.data.slice(0,7)<=mes))
  const base = plano.base.trim()?ler(plano.base):saldo
  const reserva = ler(plano.reserva.trim()||'0')
  const livre = base-contas-reserva
  const valido = base!==null && reserva!==null && Number.isSafeInteger(livre)
  const diario = Math.floor(Math.max(0,livre)/dias)
  const semana = Math.min(dias,7)
  const gasto = gastos.find(g=>g.categoria===categoria)?.valor || 0
  const economia = Math.floor(gasto*plano.taxa/100)
  return <div className="rd-grid">
    <section className="rd-box">
      <h2>Meu plano de {formatar(hoje,{month:'long'})}</h2>
      <p>Usamos as entradas menos as saídas do mês. Se preferir, informe quanto tem agora, antes de pagar as contas em aberto.</p>
      <form onSubmit={e=>{e.preventDefault();if(valido)salvar({planos:{...rotina.planos,[chave]:plano}})}}>
        <label>Saldo disponível agora (R$)<input type={oculto?'password':'text'} inputMode="decimal" value={plano.base} placeholder={'Automático · '+reais(saldo)} onChange={e=>mudar({base:e.target.value})}/></label>
        {plano.base && <small>O saldo manual fica fixo até você atualizar ou limpar o campo.</small>}
        <label>Quanto quero guardar (R$)<input type={oculto?'password':'text'} inputMode="decimal" value={plano.reserva} placeholder="0,00" onChange={e=>mudar({reserva:e.target.value})}/></label>
        <div className="rd-row">Contas e parcelas até o fim do mês<b>{reais(contas)}</b></div>
        <small>Inclui vencimentos anteriores em aberto. O plano vale para o perfil selecionado e fica salvo neste navegador.</small>
        {!valido&&<p role="alert">Confira os valores. Use o formato 150,00.</p>}
        <button className="fin-btn" disabled={!valido}>Salvar plano</button>
      </form>
    </section>
    <div className="rd-stack">
      <section className="rd-box rd-result" aria-live="polite">
        <small>{dias} {dias===1?'dia restante':'dias restantes'}, incluindo hoje</small>
        <h2>{livre<0&&valido?'Falta para cobrir o plano':'Posso gastar por dia'}</h2>
        <strong>{valido?reais(livre<0?-livre:diario):'—'}</strong>
        {valido && (livre<0?<p>Sem margem para novas despesas. Revise o saldo e a reserva.</p>:<>
          <div className="rd-row">Para {semana===1?'hoje':semana+' dias'}<b>{reais(diario*semana)}</b></div>
          <div className="rd-row">Livre até o fim do mês<b>{reais(livre)}</b></div></>)}
      </section>
      <section className="rd-box">
        <h2>Onde posso economizar?</h2>
        {gastos.length?<div className="rd-stack">
          <label>Gastos deste mês<select value={categoria} onChange={e=>setCategoria(e.target.value)}>{gastos.map(g=><option key={g.categoria}>{g.categoria}</option>)}</select></label>
          <label>Simular uma redução de {plano.taxa}%<input type="range" min="0" max="100" step="5" value={plano.taxa} onChange={e=>mudar({taxa:Number(e.target.value)})}/></label>
          <p>Se gastar {reais(gasto-economia)} em vez de {reais(gasto)} no próximo mês, você economiza <b>{reais(economia)}</b>. A simulação mantém seu saldo atual.</p>
        </div>:<p>Registre uma saída neste mês para simular reduções por categoria.</p>}
      </section>
    </div>
  </div>
}
