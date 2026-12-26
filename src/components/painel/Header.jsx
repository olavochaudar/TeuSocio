import { useEffect, useMemo, useRef, useState } from 'react'
import { Estrutura } from './Estrutura'
import { InicioFinanceiro } from './InicioFinanceiro'
import { Cotidiano } from './Cotidiano'
import { Automatico } from './Automatico'
import { Rotina } from './Rotina'
import { Painel } from './Painel'
import { Editor } from './Editor'
import { carregar, guardar, iso, modulos, tipos, areas, visiveis } from './regras/dados'
import { calcular } from './regras/motor'
import { executar, vazio } from './regras/automatico'
import { alertasDe } from './regras/alertas'
import './estilos/Painel.css'
import './estilos/Acabamento.css'
import './estilos/Vidro.css'
import './estilos/Campos.css'
import './estilos/Menu.css'
import './estilos/Registros.css'
import './estilos/Limpo.css'
import './estilos/Celular.css'
import './estilos/Animacoes.css'

function rota() {
  return window.location.hash.slice(1) || 'inicio'
}

export function Header({ usuario, sair, aviso }) {
  const previa = import.meta.env.DEV && usuario.id === 'demonstracao'
  const [base,setBase] = useState(()=>carregar(usuario,previa))
  const [aba,setAba] = useState(rota)
  const [editor,setEditor] = useState(null)
  const [mensagem,setMensagem] = useState('')
  const [hoje,setHoje] = useState(()=>iso(new Date()))
  const [mes,setMes] = useState(hoje.slice(0,7))
  const [filtro,setFiltro] = useState(base.dados?.perfil.filtro || 'todos')
  const [oculto,setOculto] = useState(false)
  useEffect(()=>{
    function atualizar() {
      setMensagem('')
      setAba(rota())
      setEditor(null)
      window.scrollTo(0,0)
    }
    window.addEventListener('hashchange',atualizar)
    const timer = setInterval(()=>setHoje(iso(new Date())),60000)
    return ()=>{
      window.removeEventListener('hashchange',atualizar)
      clearInterval(timer)
    }
  },[])
  useEffect(()=>{
    if (!mensagem) return
    const t = setTimeout(()=>setMensagem(''),3500)
    return ()=>clearTimeout(t)
  },[mensagem])

  const todos = base.dados?.itens
  const lista = useMemo(()=>(todos || []).filter(i=>filtro==='todos'||i.area===filtro),[todos,filtro])
  const resumo = useMemo(()=>calcular(lista,mes,hoje),[lista,mes,hoje])
  const verAlertas = !!base.dados?.modulos.includes('alertas')
  const avisos = useMemo(()=>verAlertas ? alertasDe(lista,mes,hoje) : [],[verAlertas,lista,mes,hoje])

  // Regras automáticas: roda ao abrir o painel, ao virar o dia e ao mudar uma regra.
  const rodar = useRef(null)
  useEffect(()=>{ rodar.current = salvar })
  useEffect(()=>{
    const auto = base.dados?.automatico
    if (!auto?.fixos.length) return
    const {novos,fixos,mudou} = executar(auto.fixos,base.dados.itens,hoje)
    if (!mudou) return
    rodar.current({...base.dados,automatico:{...auto,fixos},itens:[...novos,...base.dados.itens]},
      novos.length===1?'“'+novos[0].nome+'” foi registrado no automático.':novos.length+' registros automáticos criados.')
  },[base,hoje])

  if (base.erro) return <main role="alert">Não foi possível ler os dados locais. Verifique o armazenamento do navegador e recarregue a página.</main>
  const {itens,perfil} = base.dados
  const ativos = visiveis(base.dados.modulos)
  const area = aba==='cartoes' && ativos.includes(aba) ? 'bancos' : ativos.includes(aba) || aba==='perfil' ? aba : 'inicio'
  function navegar(id) {
    window.location.hash = id
  }
  function salvar(dados,texto='Alterações salvas neste navegador.') {
    try {
      if (localStorage.getItem(base.chave)!==base.original) return 'Os dados mudaram em outra aba. Recarregue a página antes de salvar.'
      const original = JSON.stringify(dados)
      localStorage.setItem(base.chave,original)
      setBase({...base,dados,original})
      setEditor(null)
      setMensagem(texto)
      return ''
    } catch {
      return 'Não foi possível salvar. Verifique o espaço disponível no navegador.'
    }
  }
  const disponiveis = ['saida','entrada','ativo','passivo','divida','conta','limite','meta','investimento'].filter(t=>ativos.includes(tipos[t][1]))
  const automatico = base.dados.automatico || vazio
  const Conteudo = area==='automatico' ? Automatico : area==='cotidiano' ? Cotidiano : ['agenda','tarefas','planejador'].includes(area) ? Rotina : area === 'inicio' ? InicioFinanceiro : Painel
  return (
    <Estrutura previa={previa} usuario={usuario} perfil={perfil} area={area} navegar={navegar} modulos={ativos} alertas={avisos.length} sair={sair} aviso={aviso}>
      <section className="ts-fin">
        {area==='perfil' ? <Perfil dados={base.dados} salvar={dados=>{
          const erro = salvar(dados)
          if (!erro) setFiltro(dados.perfil.filtro)
          return erro
        }} /> :
          <Conteudo pedido={aba} {...{area,perfil,ativos,previa,mes,setMes,hoje,filtro,setFiltro,oculto,setOculto,navegar,disponiveis,resumo,avisos}}
            automatico={automatico} salvarAutomatico={(novo,novosItens=itens)=>salvar({...base.dados,automatico:novo,itens:novosItens})}
            rotina={base.dados.rotina || {}} salvarRotina={rotina=>salvar({...base.dados,rotina})}
            itens={lista} todos={itens} gravar={novos=>salvar({...base.dados,itens:novos})} abrir={setEditor} />}
        {editor && <Editor key={editor.acao||'registro'} excluirItem={()=>setEditor({acao:'excluir',item:editor.item})} palavras={automatico.palavras} {...{editor,itens,hoje,mes,disponiveis,filtro}} fechar={()=>setEditor(null)}
          gravar={novos=>salvar({...base.dados,itens:novos})} />}
        {mensagem && <div className="fin-toast" role="status">{mensagem}</div>}
      </section>
    </Estrutura>
  )
}

function Perfil({dados,salvar}) {
  const [erro,setErro] = useState('')
  function atualizar(event) {
    event.preventDefault()
    const f = new FormData(event.currentTarget)
    const selecionados = f.getAll('modulo')
    if (!selecionados.length) return setErro('Escolha pelo menos uma ferramenta.')
    f.delete('modulo')
    if(!selecionados.some(k=>['movimentos','patrimonio','bancos','dividas','contas','metas','orcamento'].includes(k))) return setErro('Mantenha uma ferramenta de registro ativa.')
    const perfil = Object.fromEntries(f)
    perfil.nome = perfil.nome.trim()
    if (!perfil.nome) return setErro('Informe seu nome.')
    setErro(salvar({...dados,perfil,modulos:guardar(selecionados,dados.modulos)}))
  }
  return <>
    <h1>Perfil e preferências</h1>
    <p>Estas alterações ficam neste navegador. O e-mail de login permanece o mesmo.</p>
    <form className="fin-grid" onSubmit={atualizar}>
      <div className="fin-card fin-form">
        <h2>Seus dados</h2>
        {Object.entries({nome:'Nome',email:'E-mail de contato',celular:'Celular',empresa:'Empresa'}).map(([k,label])=>
          <label key={k}>{label}<input name={k} type={k==='email'?'email':k==='celular'?'tel':'text'} maxLength={80} required={k==='nome'} defaultValue={dados.perfil[k]} /></label>)}
        <label>Ao abrir o painel, mostrar<select name="filtro" defaultValue={dados.perfil.filtro}>
          <option value="todos">Pessoal e negócio</option>
          {Object.entries(areas).map(([k,v])=><option key={k} value={k}>{v}</option>)}
        </select></label>
      </div>
      <div className="fin-card fin-form">
        <h2>Minhas ferramentas</h2>
        <p>Escolha o que aparece no menu e no painel. Ocultar uma ferramenta mantém os registros e os totais.</p>
        {Object.entries(modulos).map(([k,v])=><label className="fin-toggle" key={k}>{v}
          <input type="checkbox" name="modulo" value={k} defaultChecked={visiveis(dados.modulos).includes(k)} />
        </label>)}
        {erro && <p role="alert">{erro}</p>}
        <button className="fin-btn">Salvar preferências</button>
      </div>
    </form>
  </>
}
