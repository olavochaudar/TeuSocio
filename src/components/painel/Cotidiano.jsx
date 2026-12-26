import { PiArrowRight, PiEye, PiEyeSlash } from 'react-icons/pi'
import { IconeRegistro } from './Icones'
import { IconeServico } from './Servico'
import { Resumo } from './Resumo'
import { TrocaMes } from './TrocaMes'
import { Numero } from './Numero'
import { curta } from './regras/dados'
import { moeda } from './regras/financas'
import { ehApp, nomeDoServico, porServico, servicoDe, servicos } from './regras/servicos'
import './estilos/Cotidiano.css'

const soma = lista => lista.reduce((s,i)=>s+i.valor,0)

export function Cotidiano({itens,mes,setMes,hoje,filtro,setFiltro,oculto,setOculto,abrir,disponiveis,navegar}) {
  const dinheiro = n => oculto ? '••••' : moeda(n)
  const gastos = itens.filter(i=>i.tipo==='saida' && i.data.startsWith(mes) && Object.hasOwn(servicos,i.categoria)).sort((a,b)=>b.data.localeCompare(a.data))
  const pode = disponiveis.includes('saida')
  const de = grupo => gastos.filter(i=>i.categoria===grupo)

  function grupoDe(categoria) {
    const lista = de(categoria)
    const total = porServico(lista)
    const azulejo = (id,nome,valor,atalho) => <button key={nome} disabled={!pode} className="cot-app" aria-label={'Registrar gasto em '+nome} data-gasto={valor>0||undefined}
      onClick={()=>abrir({tipo:'saida',atalho})}>
      <IconeServico id={id}/><span>{nome}</span>{valor>0 && <b>{dinheiro(valor)}</b>}</button>
    const fixos = servicos[categoria].filter(([id])=>id!=='outro')
    return <section className="fin-card" key={categoria}>
      <header><h2>{categoria}</h2><strong><Numero>{dinheiro(soma(lista))}</Numero></strong></header>
      <div className="cot-apps">
        {fixos.map(([id,nome])=>azulejo(id,nome,total.ids[id],{id,nome,categoria}))}
        {Object.entries(total.outros).map(([nome,valor])=>azulejo('app',nome,valor,{id:'outro',app:nome,nome,categoria}))}
        {azulejo('outro','Outro app',0,{id:'outro',nome:'',categoria})}
      </div>
      {total.sem>0 && <p className="cot-sem"><span>Sem app definido</span><b>{dinheiro(total.sem)}</b></p>}
    </section>
  }

  return <div className="cot">
    <header><h1>Comida e transporte</h1></header>
    <div className="fin-filtros">
      <select aria-label="Filtrar por área" value={filtro} onChange={e=>setFiltro(e.target.value)}>
        <option value="todos">Tudo</option><option value="pessoal">Pessoal</option><option value="negocio">Negócio</option>
      </select>
      <TrocaMes {...{mes,setMes,hoje}}/>
      <button className="fin-olho" aria-label={oculto?'Mostrar valores':'Ocultar valores'} onClick={()=>setOculto(!oculto)}>{oculto?<PiEyeSlash/>:<PiEye/>}<span>{oculto?'Mostrar':'Ocultar'} valores</span></button>
    </div>
    <Resumo dados={[['Gasto no mês',dinheiro(soma(gastos))],['Em apps',dinheiro(soma(gastos.filter(i=>ehApp(servicoDe(i)))))],['Fora dos apps',dinheiro(soma(gastos.filter(i=>!ehApp(servicoDe(i)))))]]}/>
    <p className="cot-dica">{pode?'Toque no app ou no lugar para registrar um gasto.':<button className="fin-link" onClick={()=>navegar('perfil')}>Ative Movimentações no perfil para registrar gastos</button>}</p>
    <div className="cot-grupos">{Object.keys(servicos).map(grupoDe)}</div>
    <section className="fin-card cot-lista">
      <h2>Gastos do mês</h2>
      {gastos.length>0 && pode && <p>Toque em um gasto para informar ou trocar o app.</p>}
      {gastos.map(g=>{
        const id = servicoDe(g)
        const nome = nomeDoServico(g)
        const corpo = <>{id?<IconeServico id={id==='outro'?'app':id}/>:<IconeRegistro item={g}/>}
          <span><b>{g.nome}</b><small>{[nome && nome!==g.nome ? nome : !nome && 'Sem app definido',curta(g.data)].filter(Boolean).join(', ')}</small></span>
          <b>{dinheiro(g.valor)}</b></>
        return !pode || g.origem || g.cartaoId ? <div key={g.id}>{corpo}</div>
          : <button key={g.id} aria-label={'Editar '+g.nome} onClick={()=>abrir({item:g})}>{corpo}<PiArrowRight/></button>
      })}
      {!gastos.length&&<p>Nenhum gasto com comida ou transporte neste mês.</p>}
    </section>
  </div>
}
