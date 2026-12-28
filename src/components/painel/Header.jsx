import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Estrutura } from './Estrutura'
import { InicioFinanceiro } from './InicioFinanceiro'
import { Cotidiano } from './Cotidiano'
import { Automatico } from './Automatico'
import { Rotina } from './Rotina'
import { Painel } from './Painel'
import { Editor } from './Editor'
import { JanelasBanco } from './Conectadas'
import { Empresa } from './empresa/Empresa'
import { ContextoProduto } from './produto'
import { guardar, iso, tipos, visiveis } from './regras/dados'
import { calcular } from './regras/motor'
import { executar, vazio } from './regras/automatico'
import { alertasDe } from './regras/alertas'
import { criarBancoFicticio } from './regras/bancoFicticio'
import { useBanco } from './regras/useBanco'
import { lerEmpresa } from './regras/empresa'
import { nomesDe } from './regras/produtos'
import './estilos/Painel.css'
import './estilos/Acabamento.css'
import './estilos/Vidro.css'
import './estilos/Campos.css'
import './estilos/Menu.css'
import './estilos/Registros.css'
import './estilos/Limpo.css'
import './estilos/Celular.css'
import './estilos/Animacoes.css'

const DuasEtapas = lazy(()=>import('../../pages/DuasEtapas').then(m=>({default:m.DuasEtapas})))

// A conexão com bancos só existe na prévia, com dados fictícios. No site publicado ela fica desligada.
const bancoFicticio = import.meta.env.DEV ? area => criarBancoFicticio(localStorage, undefined, area) : () => null

function rota() {
  return window.location.hash.slice(1) || 'inicio'
}

// Painel de um produto. `fonte` traz e guarda só os dados desse produto; `outro` existe quando a pessoa também tem o outro.
export function Header({ produto, fonte, outro, usuario, sair, aviso }) {
  const previa = usuario.id === 'demonstracao'
  const [dados,setDados] = useState(fonte.dados)
  const [falha,setFalha] = useState('')
  const [aba,setAba] = useState(rota)
  const [editor,setEditor] = useState(null)
  const [mensagem,setMensagem] = useState('')
  const [hoje,setHoje] = useState(()=>iso(new Date()))
  const [mes,setMes] = useState(hoje.slice(0,7))
  const filtro = produto.area
  const [oculto,setOculto] = useState(false)
  const [apiBanco] = useState(()=>previa ? bancoFicticio(produto.area) : null)
  const banco = useBanco(apiBanco,setMensagem)
  useEffect(()=>fonte.aoFalhar?.(setFalha),[fonte])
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

  const {itens,perfil} = dados
  const lista = itens
  const resumo = useMemo(()=>calcular(lista,mes,hoje),[lista,mes,hoje])
  const verAlertas = dados.modulos.includes('alertas')
  const avisos = useMemo(()=>verAlertas ? alertasDe(lista,mes,hoje) : [],[verAlertas,lista,mes,hoje])

  // Regras automáticas: roda ao abrir o painel, ao virar o dia e ao mudar uma regra.
  const rodar = useRef(null)
  useEffect(()=>{ rodar.current = salvar })
  useEffect(()=>{
    const auto = dados.automatico
    if (!auto?.fixos.length) return
    const {novos,fixos,mudou} = executar(auto.fixos,dados.itens,hoje)
    if (!mudou || fonte.leitura) return
    rodar.current({...dados,automatico:{...auto,fixos},itens:[...novos,...dados.itens]},
      novos.length===1?'“'+novos[0].nome+'” foi registrado no automático.':novos.length+' registros automáticos criados.')
  },[dados,hoje,fonte])

  const pj = produto.id==='pj'
  const nomes = nomesDe(produto)
  const ativos = visiveis(dados.modulos).filter(id=>id==='cartoes' || Object.hasOwn(nomes,id))
  const area = produto.fixas.includes(aba) ? aba : aba==='cartoes' && ativos.includes(aba) ? 'bancos' : ativos.includes(aba) || aba==='perfil' ? aba : 'inicio'
  function navegar(id) {
    window.location.hash = id
  }
  function salvar(novos,texto='Alterações salvas.') {
    const erro = fonte.gravar(novos)
    if (erro) return erro
    setDados(novos)
    setEditor(null)
    setMensagem(texto)
    return ''
  }
  const disponiveis = ['saida','entrada','ativo','passivo','divida','conta','limite','meta','investimento'].filter(t=>ativos.includes(tipos[t][1]))
  const automatico = dados.automatico || vazio
  const Conteudo = pj && ['inicio','contas','relatorios',...produto.fixas].includes(area) ? Empresa : area==='automatico' ? Automatico : area==='cotidiano' ? Cotidiano : ['agenda','tarefas','planejador'].includes(area) ? Rotina : area === 'inicio' ? InicioFinanceiro : Painel
  return (
    <ContextoProduto value={produto}>
    <Estrutura {...{produto,outro}} lugar={fonte.lugar} previa={previa} usuario={usuario} perfil={perfil} area={area} navegar={navegar} modulos={[...ativos,...produto.fixas]} alertas={avisos.length} sair={sair} aviso={falha || aviso}>
      <section className="ts-fin">
        {area==='perfil' ? <><Perfil {...{dados,salvar,produto,nomes,ativos}} lugar={fonte.lugar} />{!previa && <Suspense fallback={null}><DuasEtapas /></Suspense>}</> :
          <Conteudo pedido={aba} {...{area,perfil,ativos,nomes,previa,banco,mes,setMes,hoje,filtro,oculto,setOculto,navegar,disponiveis,resumo,avisos}}
            automatico={automatico} salvarAutomatico={(novo,novosItens=itens)=>salvar({...dados,automatico:novo,itens:novosItens})}
            dados={dados} salvarDados={salvar}
            rotina={dados.rotina || {}} salvarRotina={rotina=>salvar({...dados,rotina})}
            itens={lista} todos={itens} gravar={novos=>salvar({...dados,itens:novos})} abrir={setEditor} />}
        {editor && <Editor key={editor.acao||'registro'} excluirItem={()=>setEditor({acao:'excluir',item:editor.item})} palavras={automatico.palavras} contatos={pj?lerEmpresa(dados).contatos:[]} {...{editor,itens,hoje,mes,disponiveis,filtro}} fechar={()=>setEditor(null)}
          gravar={novos=>salvar({...dados,itens:novos})} />}
        <JanelasBanco {...{banco,navegar}}/>
        {mensagem && <div className="fin-toast" role="status">{mensagem}</div>}
      </section>
    </Estrutura>
    </ContextoProduto>
  )
}

function Perfil({dados,salvar,produto,nomes,ativos,lugar}) {
  const [erro,setErro] = useState('')
  function atualizar(event) {
    event.preventDefault()
    const f = new FormData(event.currentTarget)
    const selecionados = f.getAll('modulo')
    if (!selecionados.length) return setErro('Escolha pelo menos uma ferramenta.')
    f.delete('modulo')
    if(!selecionados.some(k=>['movimentos','patrimonio','bancos','dividas','contas','metas','orcamento'].includes(k))) return setErro('Mantenha uma ferramenta de registro ativa.')
    const perfil = {...dados.perfil,...Object.fromEntries(f)}
    perfil.nome = perfil.nome.trim()
    if (!perfil.nome) return setErro('Informe seu nome.')
    setErro(salvar({...dados,perfil,modulos:guardar(selecionados,dados.modulos)}))
  }
  return <>
    <h1>Perfil e preferências</h1>
    <p>Estas alterações ficam salvas {lugar} e valem só para o {produto.nome}. O e-mail de login permanece o mesmo.</p>
    <form className="fin-grid" onSubmit={atualizar}>
      <div className="fin-card fin-form">
        <h2>Seus dados</h2>
        {Object.entries({nome:'Nome',email:'E-mail de contato',celular:'Celular',...(produto.id==='pj' && {empresa:'Empresa'})}).map(([k,label])=>
          <label key={k}>{label}<input name={k} type={k==='email'?'email':k==='celular'?'tel':'text'} maxLength={80} required={k==='nome'} defaultValue={dados.perfil[k]} /></label>)}
      </div>
      <div className="fin-card fin-form">
        <h2>Minhas ferramentas</h2>
        <p>Escolha o que aparece no menu e no painel. Ocultar uma ferramenta mantém os registros e os totais.</p>
        {Object.entries(nomes).map(([k,v])=><label className="fin-toggle" key={k}>{v}
          <input type="checkbox" name="modulo" value={k} defaultChecked={ativos.includes(k)} />
        </label>)}
        {erro && <p role="alert">{erro}</p>}
        <button className="fin-btn">Salvar preferências</button>
      </div>
    </form>
  </>
}
