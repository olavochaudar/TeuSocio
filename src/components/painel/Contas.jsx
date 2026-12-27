// Contas e cartões em uma tela só. A carteira mostra tudo; ao tocar em um item, abre o extrato ou a fatura dele.
import { useEffect, useRef, useState } from 'react'
import {
  PiArrowDownLeft, PiArrowUpRight, PiArrowsLeftRight, PiCaretLeft, PiCaretRight, PiCreditCard, PiCheck, PiCheckCircle, PiLinkSimple, PiPlus, PiReceipt, PiShoppingBag,
  PiTrash,
} from 'react-icons/pi'
import { Atalhos } from './Atalhos'
import { Bolso } from './Bolso'
import { CampoValor, Janela, Opcoes } from './Campos'
import { IconeRegistro } from './Icones'
import { CartaoVisual, SeletorCartao } from './CartaoVisual'
import { Marca } from './Marca'
import { Numero } from './Numero'
import { Categorias, Estatisticas } from './Panorama'
import { marcaDoBanco, nomeDe } from './regras/marcas'
import { fundo } from './regras/cores'
import { saldoBanco } from './regras/bancos'
import { evolucaoDoSaldo } from './regras/evolucao'
import { valorEmCentavos } from './regras/financas'
import { conferir, diasDesde, semConta, sobra, vincular } from './regras/contas'
import './estilos/Contas.css'
import './estilos/Bolso.css'

const NA_LISTA = 8
const RECENTES = 6
const COM_SELETOR = 4 // a partir daqui, deslizar um por um cansa
const total = lista => lista.reduce((s, i) => s + i.valor, 0)
const curto = data => new Date(data + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })

function conferencia(banco, hoje) {
  if (!banco.conferido) return 'Saldo ainda não conferido'
  const dias = diasDesde(banco.conferido, hoje)
  return dias <= 0 ? 'Conferido hoje' : dias === 1 ? 'Conferido ontem' : 'Conferido há ' + dias + ' dias'
}

// Curva em degraus: o saldo só muda no dia em que há registro.
function Curva({ banco, todos, mes, hoje, exibir }) {
  const { inicio, pontos } = evolucaoDoSaldo(banco, todos, mes, hoje)
  const valores = [inicio, ...pontos]
  const menor = Math.min(...valores)
  const maior = Math.max(...valores)
  if (menor === maior) return null
  const y = v => (74 - (v - menor) / (maior - menor) * 62).toFixed(1)
  const caminho = 'M0 ' + y(inicio) + pontos.map((v, i) => 'H' + (i / pontos.length * 600).toFixed(1) + 'V' + y(v)).join('') + 'H600'
  return <figure className="ct-curva">
    <svg viewBox="0 0 600 84" preserveAspectRatio="none" role="img" aria-label={'Saldo de ' + banco.nome + ' no mês: começou com ' + exibir(inicio) + ' e está em ' + exibir(pontos.at(-1))}>
      <path className="ct-area" d={caminho + 'V84H0Z'} /><path className="ct-traco" pathLength="1" d={caminho} /></svg>
    <figcaption><span>Início do mês: {exibir(inicio)}</span><span>Dia {pontos.length}: {exibir(pontos.at(-1))}</span></figcaption>
  </figure>
}

function Conferir({ banco, todos, hoje, exibir, gravar, fechar }) {
  const [texto, setTexto] = useState('')
  const [modo, setModo] = useState('acertar')
  const [erro, setErro] = useState('')
  const atual = saldoBanco(banco, todos)
  const limpo = texto.trim().replace('−', '-')
  const negativo = limpo.startsWith('-')
  const semSinal = limpo.replace(/^-\s*/, '')
  const valor = /^0+(,0{1,2})?$/.test(semSinal) ? 0 : valorEmCentavos(semSinal)
  const informado = valor == null ? null : negativo ? -valor : valor
  const diferenca = informado == null ? null : informado - atual
  function salvar(e) {
    e.preventDefault()
    if (informado == null || Math.abs(informado) > 99999999999) return setErro('Digite o saldo como aparece no banco, por exemplo 1.250,00.')
    const falha = gravar(conferir(banco, todos, informado, hoje, modo === 'registrar'))
    if (falha) setErro(falha)
    else fechar()
  }
  return <Janela titulo="Conferir saldo" fechar={fechar} salvar={salvar} erro={erro} acao={diferenca === 0 ? 'Marcar como conferido' : 'Acertar saldo'}>
    <p>Abra o aplicativo do {banco.nome} e copie o saldo que aparece lá. Se a conta estiver negativa, comece com o sinal de menos.</p>
    <CampoValor rotulo="Saldo no banco agora" name="saldo" required inputMode="text" value={texto} onChange={e => { setTexto(e.target.value); setErro('') }} />
    <dl className="co-conta">
      <div><dt>Saldo no Teu Sócio</dt><dd>{exibir(atual)}</dd></div>
      <div aria-live="polite" data-certo={diferenca === 0 || undefined}><dt>Diferença</dt>
        <dd>{diferenca == null ? '—' : diferenca === 0 ? <><PiCheck aria-hidden="true" /> Tudo certo</> : (diferenca > 0 ? '+ ' : '− ') + exibir(Math.abs(diferenca))}</dd></div>
    </dl>
    {diferenca !== null && diferenca !== 0 && <>
      <Opcoes legenda="O que fazer com a diferença?" nome="modo" valor={modo} mudar={setModo} opcoes={[['acertar', 'Só acertar o saldo'], ['registrar', 'Pôr no extrato']]} />
      <p>{modo === 'acertar' ? 'Muda o saldo da conta sem contar como entrada ou saída.'
        : 'Cria ' + (diferenca > 0 ? 'uma entrada' : 'uma saída') + ' chamada “Ajuste de saldo” com a data de hoje. Ela entra nos totais do mês.'}</p>
    </>}
  </Janela>
}

function Vincular({ banco, soltos, todos, exibir, gravar, fechar }) {
  const [fora, setFora] = useState([])
  const [manter, setManter] = useState(true)
  const [erro, setErro] = useState('')
  const ids = soltos.map(i => i.id).filter(id => !fora.includes(id))
  function salvar(e) {
    e.preventDefault()
    if (!ids.length) return setErro('Marque pelo menos um lançamento.')
    const falha = gravar(vincular(ids, banco, todos, manter))
    if (falha) setErro(falha)
    else fechar()
  }
  return <Janela titulo={'Quais são do ' + banco.nome + '?'} fechar={fechar} salvar={salvar} erro={erro}
    acao={ids.length === 1 ? 'Ligar 1 lançamento' : 'Ligar ' + ids.length + ' lançamentos'}>
    <p>Desmarque o que passou por outra conta ou foi em dinheiro.</p>
    <div className="co-soltos">{soltos.map(i => <label key={i.id}>
      <input type="checkbox" checked={!fora.includes(i.id)} onChange={() => setFora(fora.includes(i.id) ? fora.filter(id => id !== i.id) : [...fora, i.id])} />
      <span><b>{i.nome}</b><small>{curto(i.data)}, {i.categoria}</small></span>
      <b className={i.tipo === 'entrada' ? 'fin-positivo' : ''}>{i.tipo === 'entrada' ? '+' : '−'} {exibir(i.valor)}</b>
    </label>)}</div>
    <label className="fin-toggle"><span>Manter o saldo de hoje
      <small>Deixe ligado se o saldo que você informou já contava com eles.</small></span>
      <input type="checkbox" checked={manter} onChange={e => setManter(e.target.checked)} /></label>
  </Janela>
}

function Extrato({ banco, todos, mes, mesNome, hoje, oculto, exibir, registravel, lancar, registrar, abrir, importar }) {
  const [tipo, setTipo] = useState('')
  const [tudo, setTudo] = useState(false)
  const entrou = i => i.tipo === 'entrada' || i.destinoId === banco.id
  const extrato = todos.filter(i => (i.bancoId === banco.id || i.destinoId === banco.id) && i.data.startsWith(mes)).sort((a, b) => b.data.localeCompare(a.data))
  const lista = extrato.filter(i => !tipo || (tipo === 'entrada') === entrou(i))
  if (!extrato.length) return <>
    <header><h2>Extrato de {mesNome}</h2></header>
    <div className="ct-sem">
      <span aria-hidden="true"><PiReceipt /></span>
      <h3>Nenhum lançamento em {mesNome}</h3>
      <p>O que entrar e sair do {banco.nome} aparece aqui.</p>
      <div>{registravel('entrada') && <button className="rg-acao" onClick={() => lancar('entrada', banco)}><PiArrowDownLeft />Registrar entrada</button>}
        {registravel('saida') && <button className="rg-acao" onClick={() => lancar('saida', banco)}><PiArrowUpRight />Registrar saída</button>}</div>
      {importar && <button className="fin-link" onClick={importar}>Importar o extrato do banco</button>}
    </div>
  </>
  return <>
    <header><h2>Extrato de {mesNome}</h2>
      <div className="co-filtro" role="group" aria-label="Mostrar no extrato">{[['', 'Tudo'], ['entrada', 'Entrou'], ['saida', 'Saiu']].map(([id, texto]) =>
        <button type="button" key={id} aria-pressed={tipo === id} onClick={() => setTipo(id)}>{texto}</button>)}</div></header>
    {!oculto && !tipo && <Curva {...{ banco, todos, mes, hoje, exibir }} />}
    {!lista.length && <p className="ct-vazio">{tipo === 'entrada' ? 'Nada entrou' : 'Nada saiu'} em {mesNome}.</p>}
    <div className="co-extrato">{lista.slice(0, tudo ? undefined : NA_LISTA).map(i => {
      const transferencia = i.tipo === 'transferencia'
      const editavel = !transferencia && !i.origem && registravel(i.tipo)
      const Linha = editavel ? 'button' : 'div'
      return <Linha className="ct-linha" key={i.id} {...(editavel && { type: 'button', onClick: () => registrar({ item: i }) })}>
        {transferencia ? <i aria-hidden="true"><PiArrowsLeftRight /></i> : <IconeRegistro item={i} />}
        <span><b>{i.nome}</b><small>{curto(i.data)}, {i.categoria.toLowerCase()}</small></span>
        <b className={entrou(i) ? 'fin-positivo' : ''}>{entrou(i) ? '+' : '−'} {exibir(i.valor)}</b>
        {transferencia && <span className="fin-acoes"><button type="button" aria-label={'Desfazer ' + i.nome} onClick={() => abrir('excluir', i)}><PiTrash /></button></span>}
      </Linha>
    })}</div>
    {lista.length > NA_LISTA && <button className="fin-link co-mais" onClick={() => setTudo(!tudo)}>{tudo ? 'Mostrar menos' : 'Ver todos (' + lista.length + ')'}</button>}
  </>
}

// Uma conta ou um cartão por vez, com os outros do mesmo tipo ao lado.
function Detalhe({ bancos, cartoes: todosCartoes, atual, emAberto, fatura, escolher, voltar, abrir, acoes, todos, gravar, hoje, mes, mesNome, oculto, exibir, ativos, navegar, registravel, lancar, registrar, conectadas = null }) {
  const [janela, setJanela] = useState(null)
  const trilho = useRef(null)
  const espera = useRef(0)
  const volta = useRef(null)
  const ehCartao = atual.tipo === 'cartao'
  const lista = ehCartao ? [] : bancos
  const cartoes = ehCartao ? todosCartoes : []
  const podeTransferir = !ehCartao && lista.some(i => i.id !== atual.id && i.tipo === 'banco')
  // No cartão, a transferência também conta: o dinheiro entrou ou saiu daquela conta.
  const daContaNoMes = (b, tipo) => total(todos.filter(i => i.data.startsWith(mes) && (tipo === 'entrada'
    ? i.tipo === 'entrada' && i.bancoId === b.id || i.destinoId === b.id : ['saida', 'transferencia'].includes(i.tipo) && i.bancoId === b.id)))
  const soltos = ehCartao ? [] : semConta(todos, mes, atual.area)

  // No celular as contas passam de lado: a escolhida fica no centro.
  useEffect(() => {
    const caixa = trilho.current
    const cartao = caixa.querySelector('[data-atual]')
    if (caixa.scrollWidth <= caixa.clientWidth || !cartao) return
    const suave = !matchMedia('(prefers-reduced-motion:reduce)').matches
    caixa.scrollTo({ left: cartao.offsetLeft - (caixa.clientWidth - cartao.offsetWidth) / 2, behavior: suave ? 'smooth' : 'auto' })
  }, [atual.id])
  useEffect(() => {
    volta.current.focus({ preventScroll: true })
    if (volta.current.getBoundingClientRect().top < 0) volta.current.scrollIntoView({ block: 'center' })
    return () => clearTimeout(espera.current)
  }, [])
  function deslizar() {
    clearTimeout(espera.current)
    espera.current = setTimeout(() => {
      const caixa = trilho.current
      // Com mais de uma conta inteira à vista, quem escolhe é o toque.
      if (!caixa || caixa.scrollWidth <= caixa.clientWidth || caixa.children[0].offsetWidth < caixa.clientWidth * .6) return
      const meio = caixa.scrollLeft + caixa.clientWidth / 2
      const distancia = el => Math.abs(el.offsetLeft + el.offsetWidth / 2 - meio)
      const perto = [...caixa.children].sort((a, b) => distancia(a) - distancia(b))[0]
      if (perto?.dataset.id && perto.dataset.id !== atual.id) escolher(perto.dataset.id)
    }, 110)
  }

  return <div className="co">
    <button type="button" className="co-volta" ref={volta} onClick={voltar}><PiCaretLeft aria-hidden="true" />Voltar para a carteira</button>
    <div className="co-carteira">
      {lista.length + cartoes.length >= COM_SELETOR && <SeletorCartao cartoes={[...lista, ...cartoes]} atual={atual} escolher={escolher} novo={() => abrir(atual.tipo)} />}
      <div className="co-trilho" ref={trilho} onScroll={deslizar} role="group" aria-label={ehCartao ? 'Seus cartões' : 'Suas contas'}>
        {lista.map(b => <button type="button" className="co-cartao" key={b.id} data-id={b.id} data-atual={b === atual || undefined} aria-pressed={b === atual} style={fundo(b)} onClick={() => escolher(b.id)}>
          <span className="co-topo"><Marca id={marcaDoBanco(b)} /><span><b>{b.nome}</b><small>Conta bancária</small></span><strong>{exibir(saldoBanco(b, todos))}</strong></span>
          <span className="co-base"><span><small>Entrou</small><b>{exibir(daContaNoMes(b, 'entrada'))}</b></span><span><small>Saiu</small><b>{exibir(daContaNoMes(b, 'saida'))}</b></span></span>
        </button>)}
        {cartoes.map(c => <button type="button" className={c === atual ? 'co-cartao co-visual' : 'co-cartao'} key={c.id} data-id={c.id} data-atual={c === atual || undefined} aria-pressed={c === atual} style={fundo(c)} onClick={() => escolher(c.id)}>
          {c === atual ? <CartaoVisual cartao={c} /> : <>
            <span className="co-topo"><Marca id={marcaDoBanco(c)} /><span><b>{c.nome}</b><small>Cartão de crédito</small></span><strong>{exibir(emAberto(c))}</strong></span>
            <span className="co-base"><span><small>Compras em aberto</small><b>{exibir(emAberto(c))}</b></span></span></>}
        </button>)}
        <button type="button" className="ct-outra" onClick={() => abrir(atual.tipo)}><PiPlus aria-hidden="true" /><span><b>{ehCartao ? 'Adicionar cartão' : 'Adicionar conta'}</b></span></button>
      </div>
      {ehCartao ? <div className="co-saldo">
        <span>{atual.valor == null ? 'Compras em aberto' : 'Limite disponível'}</span>
        <strong><Numero>{exibir(atual.valor == null ? emAberto(atual) : atual.valor - emAberto(atual))}</Numero></strong>
        {atual.valor != null && !oculto && <progress aria-label="Limite utilizado" value={emAberto(atual)} max={atual.valor} />}
        <p>{atual.valor == null ? 'Sem limite cadastrado. Edite o cartão se quiser acompanhar.' : exibir(emAberto(atual)) + ' em uso de ' + exibir(atual.valor)}</p>
        <div><small>{atual.bandeira ? nomeDe(atual.bandeira) : ehCartao ? 'Cartão' : 'Conta bancária'}</small>{acoes(atual)}</div>
      </div> : <div className="co-saldo">
        <span>Saldo no {atual.nome}</span>
        <strong><Numero>{exibir(saldoBanco(atual, todos))}</Numero></strong>
        <div><small>{conferencia(atual, hoje)}</small>{acoes(atual)}</div>
      </div>}
      <Atalhos rotulo={'Ações do ' + atual.nome} itens={ehCartao ? [
        ['Anotar compra', PiShoppingBag, () => abrir('compra', null, atual)],
      ] : [
        registravel('entrada') && ['Entrada', PiArrowDownLeft, () => lancar('entrada', atual)],
        registravel('saida') && ['Saída', PiArrowUpRight, () => lancar('saida', atual)],
        podeTransferir && ['Entre contas', PiArrowsLeftRight, () => abrir('transferencia', atual)],
        ['Conferir', PiCheckCircle, () => setJanela('conferir')],
      ]} />
    </div>
    <div className="co-lado">
            {/* Lugar do bloco "Contas conectadas". Recebe o componente pela prop `conectadas`; vazio, não ocupa espaço. */}
      <div className="co-conectadas" data-lugar="contas-conectadas">{conectadas}</div>
      {soltos.length > 0 && <button type="button" className="co-aviso" onClick={() => setJanela('vincular')}>
        <i aria-hidden="true"><PiLinkSimple /></i>
        <span><b>{soltos.length === 1 ? '1 lançamento sem conta' : soltos.length + ' lançamentos sem conta'}</b><small>Diga quais passaram pelo {atual.nome} para completar o extrato.</small></span>
        <PiCaretRight aria-hidden="true" /></button>}
      <article className="fin-card ct-detalhe"><div className="ct-troca" key={atual.id + mes}>
        {ehCartao ? fatura(atual) : <Extrato banco={atual} {...{ todos, mes, mesNome, hoje, oculto, exibir, registravel, lancar, registrar, abrir }}
          importar={ativos.includes('movimentos') ? () => navegar('movimentos') : null} />}
      </div></article>
      <p className="co-nota">O Teu Sócio só anota: não faz Pix, transferência nem pagamento.</p>
    </div>
    {janela === 'conferir' && <Conferir banco={atual} {...{ todos, hoje, exibir, gravar }} fechar={() => setJanela(null)} />}
    {janela === 'vincular' && <Vincular banco={atual} {...{ soltos, todos, exibir, gravar }} fechar={() => setJanela(null)} />}
  </div>
}

function Panorama({ bancos, itens, mes, hoje, agenda, oculto, exibir, ativos, navegar }) {
  const saldo = bancos.reduce((s, b) => s + saldoBanco(b, itens), 0)
  const daConta = new Set(bancos.map(b => b.id))
  const fluxo = tipo => total(itens.filter(i => i.tipo === tipo && daConta.has(i.bancoId) && i.data.startsWith(mes)))
  const { contas, quantidade, livre } = sobra(saldo, agenda, hoje)
  const fimDoMes = curto(hoje.slice(0, 8) + new Date(+hoje.slice(0, 4), +hoje.slice(5, 7), 0).getDate()).replace(/\.$/, '')
  return <section className="cb bv-fluxo" aria-label="Entradas, saídas e o que sobra">
    <dl className="cb-fluxo">
      <div><i aria-hidden="true"><PiArrowDownLeft /></i><dt>Entrou no mês</dt><dd><Numero>{exibir(fluxo('entrada'))}</Numero></dd></div>
      <div data-saiu=""><i aria-hidden="true"><PiArrowUpRight /></i><dt>Saiu no mês</dt><dd><Numero>{exibir(fluxo('saida'))}</Numero></dd></div>
    </dl>
    <div className="co-sobra" data-falta={livre < 0 || undefined}>
      {!oculto && saldo > 0 && contas > 0 && <progress aria-label="Parte do saldo que já tem destino" max={saldo} value={Math.min(contas, saldo)} />}
      <p>{!quantidade ? <>Nada vence até {fimDoMes}. O saldo está livre.</>
        : livre < 0 ? <><b>Faltam {exibir(-livre)}</b> para pagar os {exibir(contas)} que vencem até {fimDoMes}.</>
          : <><b>Sobram {exibir(livre)}</b> depois dos {exibir(contas)} que vencem até {fimDoMes}.</>}</p>
      {quantidade > 0 && ativos.includes('agenda') && <button type="button" className="fin-link" onClick={() => navegar('agenda')}>Ver vencimentos</button>}
    </div>
  </section>
}

// O selo pequeno no canto diz de qual conta ou cartão é o lançamento.
function Linha({ item, dono, detalhe, valor, entrou, quando, acao }) {
  const Caixa = acao ? 'button' : 'div'
  return <Caixa className="tr" {...(acao && { type: 'button', onClick: acao })}>
    <span className="tr-icone">{item.tipo === 'transferencia' ? <i className="tr-troca" aria-hidden="true"><PiArrowsLeftRight /></i> : <IconeRegistro item={item} />}
      {dono && <span className="tr-dono"><Marca id={marcaDoBanco(dono)} /></span>}</span>
    <span><b>{item.nome}</b><small>{detalhe}</small></span>
    <span><b className={entrou ? 'fin-positivo' : undefined}>{valor}</b><small>{quando}</small></span>
  </Caixa>
}

function Recentes({ titulo, linhas, vazio }) {
  const [tudo, setTudo] = useState(false)
  return <section className="bv-lista">
    <header><h2>{titulo}</h2>{linhas.length > RECENTES && <button type="button" className="fin-link" aria-expanded={tudo} onClick={() => setTudo(!tudo)}>{tudo ? 'Ver menos' : 'Ver todas'}</button>}</header>
    {linhas.length ? <div>{linhas.slice(0, tudo ? undefined : RECENTES)}</div> : <p className="ct-vazio">{vazio}</p>}
  </section>
}

const abas = [['cartoes', 'Cartões'], ['contas', 'Contas'], ['categorias', 'Categorias'], ['estatisticas', 'Estatísticas']]

export function Contas(props) {
  const { bancos, cartoes, atual, escolher, inicial, foco, convite, conectadas, itens, todos, abrir, exibir, mes, mesNome, emAberto, aPagar, registravel, registrar } = props
  const [aba, setAba] = useState(inicial)
  const barra = useRef(null)
  const vista = atual ? (atual.tipo === 'cartao' ? 'cartoes' : 'contas') : aba
  // Depois de conectar um banco, a lista dele precisa estar na tela.
  if (foco && !['cartoes', 'contas'].includes(aba)) setAba('contas')
  function trocar(id) {
    setAba(id)
    escolher(null)
  }
  function voltar() {
    trocar(vista)
    barra.current.querySelector('[aria-current]').focus({ preventScroll: true })
  }
  const donos = new Map([...bancos, ...cartoes].map(i => [i.id, i]))
  const somar = (lista, ler) => lista.reduce((s, i) => s + ler(i), 0)
  const quantos = (n, um, varios) => n === 1 ? 'Ver ' + um : 'Ver ' + n + ' ' + varios

  function carteira() {
    const cartao = vista === 'cartoes'
    const compras = cartao ? todos.filter(i => i.tipo === 'divida' && donos.has(i.cartaoId)) : []
    const movimentos = cartao ? [] : todos.filter(i => ['entrada', 'saida', 'transferencia'].includes(i.tipo) && (donos.has(i.bancoId) || donos.has(i.destinoId)) && i.data.startsWith(mes))
    const recentes = (cartao ? compras : movimentos).sort((a, b) => b.data.localeCompare(a.data))
    const lancar = tipo => registrar({ tipo, area: bancos[0].area, bancoId: bancos.length === 1 ? bancos[0].id : undefined })
    return <div className="bv">
      <div className="bv-bolso">
        {cartao ? <Bolso key="cartoes" itens={cartoes} rotulo="Total devido" valor={exibir(somar(cartoes, emAberto))} ver={quantos(cartoes.length, 'cartão', 'cartões')} abrir={escolher}
          detalhe={c => c.bandeira ? nomeDe(c.bandeira) : 'Crédito'} rodape={cartoes.length > 0 && 'Em ' + mesNome + ': ' + exibir(somar(cartoes, aPagar))} novo={() => abrir('cartao')} textoNovo="Adicionar cartão" />
          : <Bolso key="contas" itens={bancos} rotulo="Saldo total" valor={exibir(somar(bancos, b => saldoBanco(b, todos)))} ver={quantos(bancos.length, 'conta', 'contas')} abrir={escolher}
            detalhe={b => exibir(saldoBanco(b, todos))} novo={() => abrir('banco')} textoNovo="Adicionar conta" />}
        <Atalhos rotulo={cartao ? 'Ações dos cartões' : 'Ações das contas'} itens={cartao ? [
          cartoes.length > 0 && ['Anotar compra', PiShoppingBag, () => abrir('compra')],
          ['Novo cartão', PiCreditCard, () => abrir('cartao')],
        ] : [
          bancos.length > 0 && registravel('entrada') && ['Entrada', PiArrowDownLeft, () => lancar('entrada')],
          bancos.length > 0 && registravel('saida') && ['Saída', PiArrowUpRight, () => lancar('saida')],
          bancos.length > 1 && ['Entre contas', PiArrowsLeftRight, () => abrir('transferencia', bancos[0])],
          ['Nova conta', PiPlus, () => abrir('banco')],
        ]} />
      </div>
      <Recentes key={vista} titulo={cartao ? 'Compras recentes' : 'Movimentações de ' + mesNome}
        vazio={cartao ? 'As compras que você anotar no cartão aparecem aqui.' : 'Nada entrou nem saiu das contas em ' + mesNome + '.'}
        linhas={recentes.map(i => cartao
          ? <Linha key={i.id} item={i} dono={donos.get(i.cartaoId)} detalhe={i.categoria + (i.parcelas > 1 ? ', em ' + i.parcelas + 'x' : '')} valor={exibir(i.valor)}
            quando={'1ª fatura ' + curto(i.data)} acao={() => escolher(i.cartaoId)} />
          : <Linha key={i.id} item={i} dono={donos.get(i.bancoId) || donos.get(i.destinoId)} detalhe={i.categoria} entrou={i.tipo === 'entrada'} quando={curto(i.data)}
            valor={(i.tipo === 'entrada' ? '+ ' : i.tipo === 'saida' ? '− ' : '') + exibir(i.valor)}
            acao={i.tipo !== 'transferencia' && !i.origem && registravel(i.tipo) ? () => registrar({ item: i }) : null} />)} />
      <div className="bv-extra">
        {!cartao && bancos.length > 0 && <Panorama {...props} />}
        {convite}
        <div className="co-conectadas" data-lugar="contas-conectadas">{conectadas}</div>
        <p className="co-nota">O Teu Sócio só anota: não faz Pix, transferência nem pagamento.</p>
      </div>
    </div>
  }

  return <>
    <nav className="bv-abas" aria-label="Contas e cartões" ref={barra}>{abas.map(([id, texto]) =>
      <button type="button" key={id} aria-current={id === vista ? 'true' : undefined} onClick={() => trocar(id)}>{texto}</button>)}</nav>
    {atual ? <Detalhe {...props} voltar={voltar} />
      : vista === 'categorias' ? <Categorias {...{ itens, cartoes, mes, mesNome, exibir }} oculto={props.oculto} />
        : vista === 'estatisticas' ? <Estatisticas {...props} /> : carteira()}
  </>
}
