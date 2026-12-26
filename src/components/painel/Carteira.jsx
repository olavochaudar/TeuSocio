import { useState } from 'react'
import { PiPencilSimple, PiPlus, PiTrash } from 'react-icons/pi'
import { decimal, moeda, valorEmCentavos } from './regras/financas'
import { CampoValor, EscolhaCategoria, EscolhaMarca, Janela, Opcoes } from './Campos'
import { Contas } from './Contas'
import { Resumo } from './Resumo'
import { Numero } from './Numero'
import { IconeRegistro } from './Icones'
import { CartaoVisual } from './CartaoVisual'
import { bancos as marcas, bandeiras, marcaDoBanco, nomeDe } from './regras/marcas'
import { areas, curta } from './regras/dados'
import { parcelasDe, restante } from './regras/motor'
import { saldoBanco } from './regras/bancos'
import './estilos/Carteira.css'
import './estilos/CartaoVisual.css'

const titulos = {
  banco:'Conta bancária', cartao:'Cartão de crédito', compra:'Compra no cartão',
  transferencia:'Anotar transferência', pagar:'Anotar pagamento feito', estornar:'Desfazer pagamento', excluir:'Excluir registro',
}
const total = lista => lista.reduce((s, i) => s + i.valor, 0)
const comprasDe = (cartao, todos) => todos.filter(i => i.tipo === 'divida' && i.cartaoId === cartao.id)
const utilizado = compras => compras.reduce((s, i) => s + restante(i), 0)
const chave = () => crypto.randomUUID()

function Formulario({ config, trocar, todos, gravar, hoje, mes, filtro, fechar, exibir, criado }) {
  const { modo, item, cartao, parcelas } = config
  const [marca, setMarca] = useState(item && marcaDoBanco(item))
  const [bandeira, setBandeira] = useState(item?.bandeira)
  const [escopo, setEscopo] = useState(filtro === 'negocio' ? 'negocio' : 'pessoal')
  const [categoria, setCategoria] = useState(item?.categoria || 'Outros')
  const [erro, setErro] = useState('')
  const [origem, setOrigem] = useState(item?.id)
  const transferir = modo === 'transferencia'
  const pagar = modo === 'pagar'
  const excluir = modo === 'excluir'
  const estornar = modo === 'estornar'
  const compra = modo === 'compra'
  const novoCadastro = modo === 'banco' || modo === 'cartao'
  const area = cartao?.area || item?.area
  const bancos = todos.filter(i => i.tipo === 'banco' && i.area === area)
  const vinculados = item && todos.some(i => [i.cartaoId, i.bancoId, i.destinoId, i.origem].includes(item.id))
  const bloqueio = excluir && (vinculados || item.pagas > 0)
  const opcoes = lista => lista.map(i => <option value={i.id} key={i.id}>{i.nome}</option>)


  function salvar(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    const banco = bancos.find(i => i.id === f.banco)
    const removido = id => todos.filter(i => i.id !== id)
    const atualizar = novo => item ? todos.map(i => i.id === novo.id ? novo : i) : [novo, ...todos]
    let novos, novo
    if (bloqueio) return
    if (excluir) {
      novos = removido(item.id)
    } else if (estornar) {
      const ultima = todos.find(i => i.tipo === 'saida' && i.origem === item.id)
      if (!ultima || !item.pagas || ultima.valor !== parcelasDe(item)[item.pagas-1].valor)
        return setErro('Confira a última parcela no extrato antes de estornar.')
      novos = removido(ultima.id).map(i => i.id === item.id ? {...i, pagas:i.pagas-1} : i)
    } else if (pagar) {
      if (f.banco && !banco) return setErro('Selecione uma conta válida.')
      const compras = comprasDe(cartao,todos)
      const ids = new Set(parcelas.map(p => p.id))
      const saidas = []
      for (const p of parcelas) {
        const c = compras.find(i => i.id === p.id)
        if (!c || c.pagas + 1 !== p.numero) return setErro('Pague as parcelas anteriores primeiro.')
        saidas.push({id:chave(),tipo:'saida',origem:c.id,area,categoria:c.categoria,data:f.data,
          valor:p.valor,nome:c.nome+' · '+p.numero+'/'+c.parcelas,bancoId:banco?.id})
      }
      novos = [...saidas,...todos.map(i => ids.has(i.id) ? {...i,pagas:i.pagas+1} : i)]
    } else {
      // O limite do cartão é opcional: sem ele, o app acompanha só as compras.
      const semLimite = modo === 'cartao' && !f.valor.trim()
      const valor = semLimite ? null : modo === 'banco' && /^0?(,0{1,2})?$/.test(f.valor.trim()) ? 0 : valorEmCentavos(f.valor)
      if (!semLimite && valor == null || valor > 99999999999) return setErro('Confira o valor em reais, por exemplo 120,50.')
      const registro = {id:chave(),data:hoje,parcelas:1,pagas:0,categoria:'Outros',...item,
        nome:f.nome?.trim() || nomeDe(f.marca),tipo:modo,area:area || f.area,valor}
      if (transferir) {
        const de = bancos.find(i => i.id === origem)
        const para = bancos.find(i => i.id === f.destino)
        if (!de || !para || de.id === para.id) return setErro('Escolha duas contas diferentes da mesma área.')
        if (valor > saldoBanco(de,todos)) return setErro('O saldo anotado em ' + de.nome + ' é menor que esse valor. Confira o saldo antes.')
        novos = [{id:chave(),tipo:'transferencia',area,valor,bancoId:de.id,destinoId:para.id,
          nome:de.nome+' → '+para.nome,data:f.data,categoria:'Transferência',parcelas:1,pagas:0}, ...todos]
      } else {
        if (!compra) Object.assign(registro, { marca: f.marca, bandeira: f.bandeira })
        if (!registro.nome) return setErro('Preencha o nome.')
        if (!compra && todos.some(i => i.tipo === modo && i.area === registro.area && i.id !== registro.id &&
          i.nome.toLowerCase() === registro.nome.toLowerCase())) return setErro('Você já tem “' + registro.nome + '” nesta área. Dê um apelido para diferenciar.')
        if (modo === 'cartao' && item && valor != null && valor < utilizado(comprasDe(item,todos)))
          return setErro('O limite precisa cobrir as compras em aberto.')
        if (compra) {
          const n = Number(f.parcelas)
          if (item?.pagas || vinculados) return setErro('Desfaça os pagamentos antes de editar.')
          if (n > valor || !Number.isInteger(n) || n < 1 || n > 600) return setErro('Confira a quantidade de parcelas.')
          const outras = comprasDe(cartao,todos).filter(i => i.id !== item?.id)
          if (cartao.valor != null && valor > cartao.valor - utilizado(outras)) return setErro('A compra supera o limite disponível.')
          Object.assign(registro,{tipo:'divida',cartaoId:cartao.id,parcelas:n,categoria:f.categoria,data:f.data})
        }
        novos = atualizar(registro)
        if (novoCadastro && !item) novo = registro.id
      }
    }
    const mensagem = gravar(novos)
    if (mensagem) setErro(mensagem)
    else {
      if (novo) criado(novo)
      fechar()
    }
  }

  return <Janela titulo={titulos[modo]} fechar={fechar} salvar={salvar} erro={erro} perigo={excluir}
    acao={bloqueio ? null : excluir?'Confirmar exclusão':pagar?'Salvar anotação':estornar?'Desfazer pagamento':transferir?'Salvar anotação':'Salvar'}>
    {excluir ? <p>{bloqueio ? 'Há registros vinculados. Remova esses vínculos antes de excluir.' : 'Excluir “'+item.nome+'”? Os saldos serão recalculados.'}</p>
    : estornar ? <p>Remover a última saída de “{item.nome}” e reabrir a parcela {item.pagas}?</p>
    : pagar ? <>
      <p>{cartao.nome} · {parcelas.length} parcela(s)</p>
      <h2>{exibir(total(parcelas))}</h2>
      <label>De qual conta saiu?<select name="banco"><option value="">Sem vínculo bancário</option>{opcoes(bancos)}</select></label>
      <label>Data do pagamento<input required type="date" min="1900-01-01" max={hoje} defaultValue={hoje} name="data"/></label>
      <p>Só anota o que você já pagou no banco. Cada parcela vira uma saída no extrato{cartao.valor != null && ' e libera o limite'}.</p>
    </>
    : transferir ? <>
      <CampoValor rotulo="Valor" name="valor" required/>
      <label>De<select value={origem} onChange={e => setOrigem(e.target.value)}>{opcoes(bancos)}</select></label>
      <label>Para<select required name="destino" key={origem}>{opcoes(bancos.filter(i => i.id !== origem))}</select></label>
      <label>Data<input type="date" required name="data" min="1900-01-01" max={hoje} defaultValue={hoje}/></label>
      <p>Só anota uma transferência que você já fez no banco. O Teu Sócio não envia dinheiro. Ela muda o saldo das duas contas e não conta como receita nem despesa.</p>
    </>
    : novoCadastro ? <>
      {trocar && !item && <Opcoes legenda="O que você quer adicionar?" nome="oque" valor={modo} mudar={trocar} opcoes={[['banco','Conta'],['cartao','Cartão de crédito']]}/>}
      <EscolhaMarca legenda={modo==='cartao'?'De onde é o cartão?':'De qual banco é a conta?'} nome="marca" lista={marcas} valor={marca} mudar={setMarca} required/>
      {modo==='cartao' && <p>Não pedimos número, validade, senha nem código do cartão.</p>}
      <label>Apelido {marca!=='outro' && '(opcional)'}<input name="nome" maxLength={55} required={marca==='outro'} defaultValue={item?.nome} placeholder={modo==='cartao'?'Ex. Cartão da loja':'Ex. Conta da casa'}/></label>
      {modo==='banco' && <CampoValor rotulo={item?'Saldo inicial':'Quanto tem na conta hoje?'} name="valor" defaultValue={decimal(item?.valor)} ajuda={item?'Para acertar o saldo de hoje, use Conferir.':'Se deixar em branco, começa em R$ 0,00.'}/>}
      {area ? <p>{areas[area]}</p> : <Opcoes legenda="Área" nome="area" valor={escopo} mudar={setEscopo} opcoes={Object.entries(areas)}/>}
      {modo==='cartao' && <details open={!!item}><summary>Bandeira e limite (opcional)</summary>
        <EscolhaMarca legenda="Bandeira" nome="bandeira" lista={bandeiras} valor={bandeira} mudar={setBandeira}/>
        <CampoValor rotulo="Limite" name="valor" defaultValue={decimal(item?.valor)} ajuda="Preencha só se quiser acompanhar quanto do limite já usou."/>
      </details>}
    </>
    : <>
      <p>{areas[area]} · {cartao.nome}</p>
      <CampoValor rotulo="Valor total" name="valor" required defaultValue={decimal(item?.valor)}/>
      <label>O que você comprou?<input name="nome" required maxLength={55} defaultValue={item?.nome} placeholder="Ex. Geladeira"/></label>
      <EscolhaCategoria valor={categoria} mudar={setCategoria}/>
      <div className="cp-par">
        <label>Parcelas<input type="number" required min="1" max="600" name="parcelas" defaultValue={item?.parcelas || 1}/></label>
        <label>Primeira fatura<input type="date" required name="data" min="1900-01-01" max="2200-12-31" defaultValue={item?.data || (mes===hoje.slice(0,7)?hoje:mes+'-01')}/></label>
      </div>
      <p>A compra entra nas dívidas e só afeta o caixa ao pagar a fatura.</p>
    </>}
  </Janela>
}

export function Carteira({ itens, todos, gravar, hoje, mes, filtro, oculto, pedido, disponiveis, ativos, agenda, navegar, abrir: registrar }) {
  const [config,setConfig] = useState(null)
  const [escolhido,setEscolhido] = useState(() => pedido === 'cartoes' ? itens.find(i => i.tipo === 'cartao')?.id : null)
  const exibir = v => oculto ? '••••' : moeda(v)
  const bancos = itens.filter(i => i.tipo === 'banco')
  const cartoes = itens.filter(i => i.tipo === 'cartao')
  const lista = [...bancos, ...cartoes]
  const abrir = (modo,item,cartao,parcelas) => setConfig({modo,item,cartao,parcelas})
  const acoes = (i,cartao) => <div className="fin-acoes">
    <button aria-label={'Editar '+i.nome} onClick={()=>abrir(cartao?'compra':i.tipo,i,cartao)}><PiPencilSimple/></button>
    <button aria-label={'Excluir '+i.nome} onClick={()=>abrir('excluir',i)}><PiTrash/></button>
  </div>

  const registravel = t => disponiveis.includes(t)
  const lancar = (t,b) => registrar({tipo:t,bancoId:b.id,area:b.area})
  const mesNome = new Date(mes+'-01T12:00').toLocaleDateString('pt-BR',{month:'long'})
  const atual = lista.find(i=>i.id===escolhido) || lista[0]
  const faturaDe = c => comprasDe(c,todos).flatMap(i=>parcelasDe(i).filter(p=>p.data.startsWith(mes))
    .map(p=>({...p,compra:i}))).sort((a,b)=>a.data.localeCompare(b.data))

  function cartao(c) {
    const compras = comprasDe(c,todos)
    const fatura = faturaDe(c)
    const abertas = fatura.filter(p=>p.numero>p.compra.pagas)
    const proximo = compras.map(i=>parcelasDe(i)[i.pagas]?.data).filter(Boolean).sort()[0]
    const pagar = parcelas => abrir('pagar',null,c,parcelas)
    const pagaveis = abertas.length>0 && abertas.every(p=>p.numero===p.compra.pagas+1)
    return <>
      <header><h2>Fatura de {mesNome}</h2>
        <button className="rg-acao" onClick={()=>abrir('compra',null,c)}><PiPlus/>Nova compra</button></header>
      {fatura.length>0 && <div className="ct-fatura"><div><strong><Numero>{exibir(total(fatura))}</Numero></strong>
        <small>{abertas.length ? exibir(total(abertas))+' em aberto' : 'Fatura paga'}</small></div>
        {pagaveis && <button className="fin-btn" onClick={()=>pagar(abertas)}>Anotar pagamento da fatura</button>}</div>}
      {proximo && <p className="cv-venc"><span>Próximo vencimento</span><b>{curta(proximo)}</b></p>}
      {!fatura.length && <p className="ct-vazio">Nenhuma parcela vence em {mesNome}.</p>}
      {fatura.map(p => <div key={p.id} className="ct-linha">
        <IconeRegistro item={p.compra}/>
        <div><b>{p.nome}</b><small>{p.numero} de {p.parcelas}, vence em {curta(p.data)}</small></div>
        <b>{exibir(p.valor)}</b>
        {p.numero<=p.compra.pagas ? <small>Paga</small> : p.numero===p.compra.pagas+1
          ? <button className="fin-link" onClick={()=>pagar([p])}>Dar baixa</button>
          : <small>Parcela anterior em aberto</small>}
      </div>)}
      {compras.length>0 && <><h3>Todas as compras</h3>
        {compras.map(i=><div key={i.id} className="ct-linha">
          <IconeRegistro item={i}/>
          <div><b>{i.nome}</b><small>{i.pagas} de {i.parcelas} pagas</small></div>
          <b>{exibir(i.valor)}</b>
          {i.pagas ? <button className="fin-link" onClick={()=>abrir('estornar',i)}>Estornar última</button> : acoes(i,c)}
        </div>)}</>}
      <p className="ct-nota">Dar baixa só anota o pagamento que você já fez no banco.</p>
    </>
  }

  const janela = config && <Formulario {...{config,todos,gravar,hoje,mes,filtro,exibir}} trocar={modo=>setConfig({...config,modo})} criado={setEscolhido} fechar={()=>setConfig(null)}/>
  if (!lista.length) return <section className="fin-carteira">
    <article className="fin-card fin-comeco"><CartaoVisual cartao={{nome:'Sua conta ou cartão'}}/><h2>Cadastre sua primeira conta ou cartão</h2>
      <p>Escolha o banco e anote quanto tem hoje. No cartão, basta dizer de onde ele é. Nada de número, validade ou senha.</p>
      <div className="ct-comeco"><button className="fin-btn" onClick={()=>abrir('banco')}><PiPlus/><span>Nova conta</span></button>
        <button className="rg-acao" onClick={()=>abrir('cartao')}><PiPlus/>Novo cartão</button></div>
    </article>
    {janela}
  </section>

  const emAberto = c => utilizado(comprasDe(c,todos))
  const aPagar = c => total(faturaDe(c).filter(p=>p.numero>p.compra.pagas))
  // O total de compras só aparece quando soma mais de um cartão.
  const resumoCartoes = <Resumo dados={[cartoes.length>1 && ['Todos os cartões',exibir(cartoes.reduce((s,c)=>s+emAberto(c),0))],
    [cartoes.length>1?'Faturas de '+mesNome:'A pagar em '+mesNome,exibir(cartoes.reduce((s,c)=>s+aPagar(c),0))]]}/>
  return <section className="fin-carteira">
    <Contas {...{bancos,cartoes,atual,escolher:setEscolhido,abrir,acoes,itens,todos,gravar,hoje,mes,mesNome,oculto,exibir,agenda,ativos,navegar,registravel,lancar,registrar,emAberto,resumoCartoes}} fatura={cartao}/>
    {janela}
  </section>
}
