import { useRef, useState } from 'react'
import { PiArrowDownLeft, PiArrowUpRight, PiChartDonut, PiChartLineUp, PiHouseLine, PiReceipt, PiScales, PiStack, PiTarget, PiTrash } from 'react-icons/pi'
import { CampoValor, EscolhaCategoria, Janela, Opcoes } from './Campos'
import { Marca } from './Marca'
import { EscolhaServico } from './Servico'
import { categorizar } from './regras/automatico'
import { marcaDoServico } from './regras/marcas'
import { nomeDoServico, servicoDe, servicos } from './regras/servicos'
import { tipos, curta, iso } from './regras/dados'
import { decimal, moeda, valorEmCentavos } from './regras/financas'
import { parcelasDe } from './regras/motor'

const chave = () => crypto.randomUUID()
const datas = {investimento:'Data de atualização',entrada:'Data',saida:'Data',divida:'Primeiro vencimento',conta:'Vencimento',meta:'Prazo'}
const valores = {investimento:'Saldo atual',meta:'Valor já guardado',divida:'Valor total com juros',limite:'Limite por mês',ativo:'Valor atual',passivo:'Valor em aberto'}

const icones = {saida:PiArrowUpRight,entrada:PiArrowDownLeft,conta:PiReceipt,divida:PiStack,meta:PiTarget,
  limite:PiChartDonut,investimento:PiChartLineUp,ativo:PiHouseLine,passivo:PiScales}
const diaAnterior = data => {const d=new Date(data+'T12:00');d.setDate(d.getDate()-1);return iso(d)}

export function Editor({editor,itens,contatos=[],palavras,fechar,gravar,hoje,mes,filtro,disponiveis,excluirItem}) {
  const {acao,item} = editor
  const escopo=filtro
  const [categoria,definirCategoria]=useState(item?.categoria || editor.atalho?.categoria || 'Outros')
  const manual=useRef(!!item || !!editor.atalho)
  const bancos=itens.filter(i=>i.tipo==='banco')
  const conta=bancos.length>0 && <label>Conta bancária<select name="bancoId" defaultValue={item?.bancoId||editor.bancoId||''}>
    <option value="">Sem vínculo bancário</option>
    {bancos.map(b=><option key={b.id} value={b.id}>{b.nome}</option>)}
  </select></label>
  const [erro,setErro] = useState('')
  const [tipo,setTipo] = useState(item?.tipo || editor.tipo)
  const [valorTexto,setValorTexto] = useState(decimal(item?.valor ?? (tipo==='meta'?0:null)))
  const [qtd,setQtd] = useState(item?.parcelas ?? 1)
  const [nomeTexto,setNomeTexto] = useState(item?.nome ?? editor.atalho?.nome ?? '')
  const [servico,setServico] = useState((item ? servicoDe(item) : editor.atalho?.id) || 'sem')
  const [app,setApp] = useState(item?.app ?? editor.atalho?.app ?? '')
  const [quando,setQuando] = useState(item?.data || editor.data || (mes===hoje.slice(0,7)?hoje:mes+'-01'))
  // No produto Empresa, a entrada pode ter um cliente; a saída e a conta, um fornecedor.
  const papel = escopo==='negocio' && {entrada:'cliente',saida:'fornecedor',conta:'fornecedor'}[tipo]
  const pessoas = contatos.filter(c=>c.tipo===papel)
  const comServico = tipo==='saida' && Object.hasOwn(servicos,categoria)
  const servicoAtual = comServico && servicos[categoria].some(([id])=>id===servico) ? servico : 'sem'
  // O nome acompanha o app escolhido enquanto a pessoa não escrever outro.
  function escolherServico(id) {
    const automatico = !nomeTexto.trim() || nomeTexto===nomeDoServico({categoria,servico,nome:''})
    if (automatico) setNomeTexto(['sem','outro'].includes(id) ? '' : nomeDoServico({categoria,servico:id}))
    setServico(id)
  }
  const escolha = comServico && <EscolhaServico {...{categoria,app}} valor={servicoAtual} mudar={escolherServico} mudarApp={setApp}/>
  const marca = ['entrada','saida','conta','divida'].includes(tipo) && marcaDoServico(nomeTexto)
  const vinculos = item ? itens.filter(i=>i.origem===item.id) : []
  const fixo = vinculos.length>0
  const valor = valorEmCentavos(valorTexto)
  const parcelada = tipo==='divida'
  const cobrar = acao==='pagar'
  const excluir = acao==='excluir'
  const estornar = acao==='estornar'
  const proxima = cobrar && parcelasDe(item)[item.pagas]
  const titulo = excluir?'Excluir registro?':cobrar?'Anotar pagamento feito':estornar?'Desfazer pagamento?':item?'Editar registro':'Novo registro'

  function salvar(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if(item?.cartaoId || item?.tipo==='transferencia')return setErro('Abra a carteira para alterar este registro.')
    let novos
    if (excluir) {
      novos = itens.filter(i=>i.id!==item.id).map(i=>i.origem===item.id?{...i,origem:null}:i)
    } else if (cobrar) {
      const saida = {id:chave(),bancoId:f.bancoId||null,origem:item.id,tipo:'saida',valor:proxima.valor,area:item.area,contatoId:item.contatoId||null,
        categoria:item.categoria,data:f.data,nome:item.nome+(parcelada?' · '+proxima.numero+'/'+item.parcelas:'')}
      novos = [saida,...itens.map(i=>i.id===item.id?{...i,pagas:i.pagas+1}:i)]
    } else if (estornar) {
      novos = itens.filter(i=>i.id!==vinculos[0].id).map(i=>i.id===item.id?{...i,pagas:i.pagas-1}:i)
    } else {
      const nome = tipo==='limite'?f.categoria:f.nome.trim()
      if (!nome) return setErro('Informe um nome.')
      const zero = ['meta','investimento'].includes(tipo) && /^0(,0{1,2})?$/.test(valorTexto.trim())
      if (!zero && (!valor || valor>99999999999)) return setErro('Digite um valor positivo em reais, como 125,50. Limite de R$ 999.999.999,99.')
      const area = escopo
      const alvo = tipo==='meta'?valorEmCentavos(f.alvo):undefined
      if (tipo==='meta' && !alvo) return setErro('Informe o valor que deseja alcançar.')
      const parcelas = parcelada?Number(qtd):1
      const pagas = fixo ? item.pagas : Number(f.pagas ?? item?.pagas ?? 0)
      if (pagas>parcelas || parcelas>(valor??0) && parcelada) return setErro('Confira o número de parcelas e quantas já foram pagas.')
      if (tipo==='limite' && itens.some(i=>i.tipo===tipo && i.categoria===f.categoria && i.id!==item?.id))
        return setErro('Essa categoria já tem um limite. Edite o limite existente.')
      const registro = {id:item?.id || chave(),tipo,nome,area,categoria:f.categoria || 'Outros',
        valor:valor??0,parcelas,pagas,alvo,data:f.data || item?.data || hoje}
      if (papel && (f.contatoId || item?.contatoId)) registro.contatoId = f.contatoId || null
      if (item?.guia) registro.guia = item.guia
      if (comServico) {
        // "Sem app" só é gravado quando muda o que o nome já indicava.
        if (servicoAtual!=='sem' || item?.servico || servicoDe(registro)) registro.servico = servicoAtual
        if (servicoAtual==='outro') {
          registro.app = app.trim()
          if (!registro.app) return setErro('Escreva o nome do app.')
        }
      }
      if(tipo==='investimento'){
        const custo=valorEmCentavos(f.custo)
        if(!custo || custo>99999999999) return setErro('Confira o valor aplicado.')
        Object.assign(registro,{custo,classe:f.classe})
      }
      if (['entrada','saida'].includes(tipo)) registro.bancoId=f.bancoId || null
      if (tipo==='conta' && !item && Number(f.repetir)>1) {
        const n=Number(f.repetir)
        const serie=chave()
        const datas=parcelasDe({...registro,tipo:'divida',valor:n,parcelas:n})
        return setErro(gravar([...datas.map(p=>({...registro,id:chave(),serie,data:p.data})),...itens]))
      }
      novos = item ? itens.map(i=>i.id===item.id?registro:i) : [registro,...itens]
    }
    setErro(gravar(novos))
  }
  return <Janela titulo={titulo} fechar={fechar} salvar={salvar} erro={erro} perigo={excluir}
    acao={excluir?'Confirmar exclusão':estornar?'Desfazer pagamento':cobrar?'Salvar anotação':'Salvar registro'}>
    {excluir ? <p>Remover “{item.nome}”? {fixo && 'As saídas já registradas serão mantidas.'}</p> :
      estornar ? <p>O último pagamento de {moeda(vinculos[0].valor)} de “{item.nome}” voltará a ficar em aberto. A saída correspondente será retirada do extrato.</p> :
      cobrar ? <>
        <p>{item.nome} · {proxima.numero}/{item.parcelas} · Vencimento em {curta(proxima.data)}</p>
        <h2>{moeda(proxima.valor)}</h2>
        {conta}
        <label>Data do pagamento<input type="date" name="data" required min="1900-01-01" max={hoje} defaultValue={hoje}/></label>
        <p>Só anota o que você já pagou: entra uma saída no extrato e a conta sai dos vencimentos. O Teu Sócio não faz o pagamento.</p>
      </> : <>
        {!item && !editor.atalho?.categoria && <Opcoes legenda="O que você quer registrar?" nome="tipo" modo="chips" valor={tipo}
          mudar={k=>{setTipo(k);setErro('');setQtd(1)}}
          opcoes={disponiveis.map(k=>{const Icone=icones[k];return [k,tipos[k][0],<Icone key={k} aria-hidden="true"/>]})}/>}
        {editor.atalho?.categoria && escolha}
        <CampoValor rotulo={valores[tipo] || 'Valor'} required name="valor" readOnly={fixo} value={valorTexto} onChange={e=>setValorTexto(e.target.value)}/>
        {tipo!=='limite' && <label>Nome
          <span className="cp-nome">{marca && <Marca id={marca}/>}
            <input name="nome" required maxLength={65} value={nomeTexto} autoComplete="off"
              placeholder={tipo==='ativo'?'Ex. Reserva de emergência':tipo==='entrada'?(escopo==='negocio'?'Ex. Venda no balcão':'Ex. Salário'):'Ex. Mercado do bairro'}
              onChange={e=>{setNomeTexto(e.target.value);if(!manual.current)definirCategoria(categorizar(e.target.value,palavras))}}/></span></label>}
        {['divida','conta','limite','entrada','saida'].includes(tipo) &&
          <EscolhaCategoria valor={categoria} mudar={c=>{manual.current=true;definirCategoria(c)}}/>}
        {!editor.atalho?.categoria && escolha}
        {tipo==='investimento'&&<>
          <CampoValor rotulo="Valor aplicado" name="custo" required defaultValue={decimal(item?.custo)}/>
          <label>Classe<select name="classe" defaultValue={item?.classe}>{['Renda fixa','Ações','Fundos','Previdência','Poupança','Outros'].map(c=><option key={c}>{c}</option>)}</select></label>
        </>}
        {tipo==='meta' && <CampoValor rotulo="Objetivo" name="alvo" required defaultValue={decimal(item?.alvo)}/>}
        {parcelada && <>
          <div className="cp-par">
            <label>Parcelas mensais<input type="number" min="1" max="600" value={qtd} required readOnly={fixo} onChange={e=>setQtd(e.target.value)}/></label>
            <label>Já pagas<input name="pagas" type="number" defaultValue={item?.pagas??0} required readOnly={fixo} min="0" max={qtd}/></label>
          </div>
          <p>{fixo?'Desfaça os pagamentos para alterar os valores.':'Parcelas pagas antes do cadastro reduzem a dívida sem criar saídas retroativas.'}</p>
        </>}
        {datas[tipo] && <div className="cp-data">
          <label>{datas[tipo]}<input required type="date" name="data" min="1900-01-01" max="2200-12-31" value={quando} onChange={e=>setQuando(e.target.value)}/></label>
          {['entrada','saida'].includes(tipo) && [['Hoje',hoje],['Ontem',diaAnterior(hoje)]].map(([texto,d])=>
            <button type="button" key={d} aria-pressed={quando===d} onClick={()=>setQuando(d)}>{texto}</button>)}
        </div>}
        {tipo==='conta'&&!item&&<label>Repetir por quantos meses?
          <input type="number" name="repetir" required min="1" max="60" defaultValue="1"/>
          <small>Cada vencimento será uma conta independente. Use 1 para uma conta avulsa.</small></label>}
        {pessoas.length>0 && <label>{papel==='cliente'?'Cliente':'Fornecedor'}<select key={papel} name="contatoId" defaultValue={item?.contatoId||editor.contatoId||''}>
          <option value="">Não informar</option>
          {pessoas.map(c=><option key={c.id} value={c.id}>{c.nome}</option>)}
        </select></label>}
        {['entrada','saida'].includes(tipo) && conta}
        {tipo==='passivo' && <p>Inclua apenas obrigações que ainda não estão em contas ou dívidas.</p>}
        {tipo==='meta' && <p>Acompanhe aqui o valor guardado. Isso não cria uma movimentação.</p>}
        {item && <button type="button" className="fin-link cp-excluir" onClick={excluirItem}><PiTrash aria-hidden="true"/>Excluir registro</button>}
      </>}
  </Janela>
}
