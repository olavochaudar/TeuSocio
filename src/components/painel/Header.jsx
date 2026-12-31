import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Estrutura } from './Estrutura'
import { InicioFinanceiro } from './InicioFinanceiro'
import { Cotidiano } from './Cotidiano'
import { Automatico } from './Automatico'
import { Rotina } from './Rotina'
import { Painel } from './Painel'
import { Editor } from './Editor'
import { Perfil } from './Perfil'
import { EsqueletoCard } from '../Esqueleto'
import { JanelasBanco } from './Conectadas'
import { Empresa } from './empresa/Empresa'
import { ContextoDono, ContextoProduto } from './produto'
import { iso, tipos, visiveis } from './regras/dados'
import { calcular } from './regras/motor'
import { executar, vazio } from './regras/automatico'
import { alertasDe } from './regras/alertas'
import { criarBancoFicticio } from './regras/bancoFicticio'
import { useBanco } from './regras/useBanco'
import { lerEmpresa } from './regras/empresa'
import { analisar } from './regras/inteligencia'
import { centrosDe } from './regras/dre'
import { nomesDe } from './regras/produtos'
import { comConta } from '../../acesso/recursos'
import { contaFicticia, contaNuvem, dataLonga } from '../../acesso/conta'
import { cliente } from '../../auth'
import './estilos/Painel.css'
import './estilos/Acabamento.css'
import './estilos/Vidro.css'
import './estilos/Campos.css'
import './estilos/Menu.css'
import './estilos/Registros.css'
import './estilos/Limpo.css'
import './estilos/Celular.css'
import './estilos/Animacoes.css'
import './estilos/Esmeralda.css'

const Conta = lazy(()=>import('../../pages/Conta').then(m=>({default:m.Conta})))
const Seguranca = lazy(()=>import('../../pages/Seguranca').then(m=>({default:m.Seguranca})))

// Na demonstração, assinatura e exclusão são simuladas, e só no desenvolvimento.
const criarConta = (previa, produto) => !comConta ? null : !previa ? contaNuvem(cliente) : import.meta.env.DEV ? contaFicticia(produto) : null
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
  const [conta] = useState(()=>criarConta(previa,produto.id))
  const [excluirEm,setExcluirEm] = useState(null)
  // Exclusão marcada aparece em todas as telas, para ninguém ser pego de surpresa.
  useEffect(()=>{
    let ativo = true
    conta?.ler().then(e=>{ if (ativo) setExcluirEm(e.excluir_em) },()=>{})
    return ()=>{ ativo = false }
  },[conta])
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
  // Na empresa, o número do menu conta só o que pede atenção na Central de Inteligência.
  const avisos = useMemo(()=>!verAlertas ? [] : produto.id==='pj'
    ? analisar(lerEmpresa(dados),lista,hoje,dados.automatico?.fixos).filter(a=>a.grau>1) : alertasDe(lista,mes,hoje),[verAlertas,produto,dados,lista,mes,hoje])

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
  const area = produto.fixas.includes(aba) ? aba : aba==='cartoes' && ativos.includes(aba) ? 'bancos' : ativos.includes(aba) || aba==='perfil' || (aba==='conta' && conta) ? aba : 'inicio'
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
  // Traz o andamento que o funcionário marcou na conta dele, sem gravar nada.
  async function atualizarTarefas() {
    const tarefas = await fonte.tarefasAgora?.().catch(()=>null)
    if (tarefas) setDados(d=>({...d,empresa:{...d.empresa,tarefas}}))
  }
  const disponiveis = ['saida','entrada','ativo','passivo','divida','conta','limite','meta','investimento'].filter(t=>ativos.includes(tipos[t][1]))
  const automatico = dados.automatico || vazio
  const Conteudo = pj && ['inicio','contas','relatorios','alertas',...produto.fixas].includes(area) ? Empresa : area==='automatico' ? Automatico : area==='cotidiano' ? Cotidiano : ['agenda','tarefas','planejador'].includes(area) ? Rotina : area === 'inicio' ? InicioFinanceiro : Painel
  return (
    <ContextoProduto value={produto}><ContextoDono value={usuario.id+':'+produto.id}>
    <Estrutura {...{produto,outro}} lugar={fonte.lugar} previa={previa} usuario={usuario} perfil={perfil} area={area} navegar={navegar} modulos={[...ativos,...produto.fixas]} alertas={avisos.length} sair={sair} temConta={!!conta} aviso={falha || (excluirEm && 'Sua conta será excluída em '+dataLonga(excluirEm)+'. Para desistir, abra Assinatura e conta no menu do perfil.') || aviso}>
      <section className="ts-fin">
        {area==='conta' ? <Suspense fallback={<EsqueletoCard />}><Conta fonte={conta} usuario={usuario} aoMudar={e=>setExcluirEm(e.excluir_em)} /></Suspense> : area==='perfil' ? <><Perfil {...{dados,salvar,produto,nomes,ativos,usuario}} lugar={fonte.lugar} />{!previa && <Suspense fallback={<EsqueletoCard />}><Seguranca usuario={usuario} /></Suspense>}</> :
          <Conteudo pedido={aba} {...{area,perfil,ativos,nomes,previa,banco,mes,setMes,hoje,filtro,oculto,setOculto,navegar,disponiveis,resumo,avisos}}
            automatico={automatico} salvarAutomatico={(novo,novosItens=itens)=>salvar({...dados,automatico:novo,itens:novosItens})}
            dados={dados} salvarDados={salvar} conferir={fonte.conferir} fonteCorreio={fonte.correio} atualizarTarefas={atualizarTarefas}
            rotina={dados.rotina || {}} salvarRotina={rotina=>salvar({...dados,rotina})}
            itens={lista} todos={itens} gravar={novos=>salvar({...dados,itens:novos})} abrir={setEditor} />}
        {editor && <Editor key={editor.acao||'registro'} excluirItem={()=>setEditor({acao:'excluir',item:editor.item})} palavras={automatico.palavras} contatos={pj?lerEmpresa(dados).contatos:[]} centros={pj?centrosDe(lerEmpresa(dados),itens):[]} {...{editor,itens,hoje,mes,disponiveis,filtro}} fechar={()=>setEditor(null)}
          gravar={novos=>salvar({...dados,itens:novos})} />}
        <JanelasBanco {...{banco,navegar}}/>
        {mensagem && <div className="fin-toast" role="status">{mensagem}</div>}
      </section>
    </Estrutura>
    </ContextoDono></ContextoProduto>
  )
}
