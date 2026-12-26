import { useState } from 'react'
import { lerExtrato, normalizar, exportar } from './regras/extrato'
import { categorizar } from './regras/automatico'
import { areas, categorias, curta } from './regras/dados'
import { moeda } from './regras/financas'
import { ListaPorDia } from './Registros'
import './estilos/Ferramentas.css'

export function Extrato({palavras,extrato,todos,gravar,filtro,mes,linha,oculto,ativos,setMes}) {
  const [busca,setBusca]=useState('')
  const [categoria,setCategoria]=useState('')
  const [tipo,setTipo]=useState('')
  const [banco,setBanco]=useState('')
  const [lote,setLote]=useState([])
  const [erro,setErro]=useState('')
  const [limite,limitar]=useState(25)
  const bancos=todos.filter(i=>i.tipo==='banco'&&(filtro==='todos'||filtro===i.area))
  const [area,setArea]=useState(filtro==='todos'?'pessoal':filtro)
  const [destino,setDestino]=useState('')
  const filtrados=extrato.filter(i=>(!categoria||i.categoria===categoria)&&(!tipo||tipo===i.tipo)&&(!banco||i.bancoId===banco)&&normalizar(i.nome).includes(normalizar(busca)))
  const chave = i=>[i.area,i.bancoId||'',i.data,i.tipo,i.valor,normalizar(i.nome)].join('|')
  const [pagina,setPagina]=useState(0)
  async function ler(e) {
    const file=e.target.files[0]
    if(!file)return
    e.target.value=''
    setErro('')
    setLote([])
    try {
      if(file.size>2000000) throw Error('O arquivo precisa ter menos de 2 MB.')
      const vistos=new Set(todos.map(chave))
      const dados=lerExtrato(await file.text(),nome=>categorizar(nome,palavras)).map(i=>{
        const item={...i,area,bancoId:destino||null}
        const repetido=vistos.has(chave(item))
        vistos.add(chave(item))
        return {...item,repetido,incluir:!repetido}
      })
      setLote(dados)
      setPagina(0)
    } catch(err){setErro(err.message)}
  }
  function importar() {
    const novos=lote.filter(i=>i.incluir).map(i=>({id:i.id,tipo:i.tipo,valor:i.valor,nome:i.nome,categoria:i.categoria,data:i.data,area:i.area,bancoId:i.bancoId,pagas:0,parcelas:1}))
    if(!novos.length)return
    const falha=gravar([...novos,...todos])
    if(falha)return setErro(falha)
    setMes(novos[0].data.slice(0,7))
    setLote([]);setBusca('');setCategoria('');setBanco('');setTipo('');setErro('')
  }
  const editar=(id,patch)=>setLote(lote.map(i=>i.id===id?{...i,...patch}:i))
  return <>
    <div className="ft-tools">
      <input type="search" placeholder="Buscar no mês" aria-label="Buscar lançamento" value={busca} onChange={e=>setBusca(e.target.value)}/>
      <select aria-label="Filtrar categoria" value={categoria} onChange={e=>setCategoria(e.target.value)}><option value="">Categorias</option>{categorias.map(c=><option key={c}>{c}</option>)}</select>
      <select aria-label="Filtrar tipo" value={tipo} onChange={e=>setTipo(e.target.value)}><option value="">Tipos</option><option value="entrada">Entradas</option><option value="saida">Saídas</option></select>
      {bancos.length>0 && <select aria-label="Filtrar conta" value={banco} onChange={e=>setBanco(e.target.value)}><option value="">Contas</option>{bancos.map(b=><option key={b.id} value={b.id}>{b.nome}</option>)}</select>}
      <button className="fin-link" disabled={!filtrados.length} onClick={()=>exportar(filtrados,'extrato-'+mes)}>Exportar CSV</button>
    </div>
    <details className="ft-import"><summary>Importar extrato</summary>
      <p>CSV em UTF-8 com Data, Descrição e Valor. Use valores negativos para saídas e um arquivo por conta. Revise as sugestões antes de confirmar.</p>
      <div className="ft-tools">
        <button className="fin-link" onClick={()=>exportar([{data:mes+'-01',nome:'Mercado',tipo:'saida',valor:4590,categoria:'Alimentação',area}],'modelo')}>Baixar modelo</button>
        {filtro==='todos'&&<select aria-label="Importar para" disabled={!!lote.length} value={area} onChange={e=>{setArea(e.target.value);setDestino('')}}>{Object.entries(areas).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>}
        {ativos.includes('bancos')&&<select disabled={!!lote.length} aria-label="Conta de destino" value={destino} onChange={e=>setDestino(e.target.value)}><option value="">Sem vínculo bancário</option>{bancos.filter(b=>b.area===area).map(b=><option key={b.id} value={b.id}>{b.nome}</option>)}</select>}
        <input type="file" accept=".csv,text/csv" onChange={ler} aria-label="Arquivo CSV"/>
      </div>
      {erro&&<p role="alert">{erro}</p>}
      {lote.length>0&&<>
        <p>{lote.length} registros · {lote.filter(i=>i.repetido).length} possíveis duplicatas desmarcadas.</p>
        {lote.slice(pagina,pagina+15).map(i=><div className="ft-revisao" key={i.id}>
          <label><input type="checkbox" checked={i.incluir} onChange={e=>editar(i.id,{incluir:e.target.checked})}/> {i.nome}
            <small>{curta(i.data)} · {i.tipo==='entrada'?'+':'−'} {oculto?'••••':moeda(i.valor)} {i.repetido?'· Verifique duplicidade':''}</small>
          </label>
          <select aria-label={'Categoria de '+i.nome} value={i.categoria} onChange={e=>editar(i.id,{categoria:e.target.value})}>{categorias.map(c=><option key={c}>{c}</option>)}</select>
        </div>)}
        {pagina>0&&<button onClick={()=>setPagina(pagina-15)}>Anterior</button>}
        {pagina+15<lote.length&&<button onClick={()=>setPagina(pagina+15)}>Próxima</button>}
        <div className="fin-row"><button onClick={()=>setLote([])}>Cancelar</button><button className="fin-btn" disabled={!lote.some(i=>i.incluir)} onClick={importar}>Importar {lote.filter(i=>i.incluir).length} registros</button></div>
      </>}
    </details>
    {filtrados.length>0 && <p className="toque">Toque em um lançamento para editar ou excluir.</p>}
    {!filtrados.length && <p>Nenhum registro para estes filtros.</p>}
    <ListaPorDia registros={filtrados} limite={limite} dinheiro={v=>oculto?'••••':moeda(v)} linha={i=>linha(i,bancos.find(b=>b.id===i.bancoId)?.nome)}/>
    {filtrados.length>limite&&<button className="fin-link" onClick={()=>limitar(limite+25)}>Mostrar mais</button>}
  </>
}

