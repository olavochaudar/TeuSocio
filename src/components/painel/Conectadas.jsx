import { useEffect, useRef, useState } from 'react'
import { PiArrowsClockwise, PiBankFill, PiCaretRight, PiCheckCircleFill, PiLinkSimple, PiLockKeyFill, PiPlugs, PiPlus, PiReceiptFill, PiXCircle } from 'react-icons/pi'
import { Janela, Opcoes } from './Campos'
import { IconeRegistro, Selo } from './Icones'
import { curta } from './regras/dados'
import './estilos/Conectadas.css'

const naturezas = {
  receita: 'Receita', gasto: 'Gasto', transferencia: 'Transferência',
  compra_cartao: 'Compra no cartão', pagamento_fatura: 'Pagamento de fatura', estorno: 'Estorno',
}
const quando = valor => new Date(valor).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
const situacao = f => f.pago_centavos >= f.total_centavos ? 'Paga' : f.pago_centavos > 0 ? 'Paga em parte' : 'Em aberto'
const Demonstracao = () => <span className="bc-demo">Demonstração</span>

// No celular o botão vem antes do resumo do mês, para aparecer sem rolar a tela.
export function BotaoBanco({ banco }) {
  if (!banco?.dados || banco.dados.conexoes.length) return null
  return <button type="button" className="bc-topo" onClick={banco.conectar}><PiLinkSimple aria-hidden="true" />Conectar conta bancária</button>
}

// Chamada para conectar. Com `resumo`, vira uma linha com a última atualização depois da primeira conexão.
export function ConviteBanco({ banco, resumo }) {
  if (!banco?.dados) return null
  const { conexoes } = banco.dados
  if (!conexoes.length) return <section className="bc-convite" aria-labelledby="bc-convite">
    <Selo icone={PiBankFill} tom="verde" />
    <div><h2 id="bc-convite">Traga os lançamentos do seu banco</h2>
      <p>Gastos, transferências e faturas entram sozinhos. Você autoriza no próprio banco, sem passar senha ao Teu Sócio.</p>
      <Demonstracao /></div>
    <button type="button" className="fin-btn" onClick={banco.conectar}><PiLinkSimple aria-hidden="true" /><span>Conectar conta bancária</span></button>
  </section>
  if (!resumo) return null
  const ultima = conexoes.map(c => c.ultima_atualizacao).sort().at(-1)
  return <button type="button" className="n-alert bc-resumo" onClick={resumo}>
    <Selo icone={PiBankFill} tom="verde" />
    <div><b>{conexoes.length === 1 ? conexoes[0].banco + ' conectado' : conexoes.length + ' contas conectadas'}</b>
      <small>Atualizado em {quando(ultima)}</small></div><PiCaretRight aria-hidden="true" />
  </button>
}

export function Conectadas({ banco, exibir }) {
  const bloco = useRef(null)
  const [tudo, setTudo] = useState(false)
  const { foco, focado } = banco || {}
  const temContas = !!banco?.dados?.conexoes.length
  useEffect(() => {
    if (!foco || !temContas) return
    bloco.current.scrollIntoView({ block: 'start' })
    bloco.current.focus({ preventScroll: true })
    focado()
  }, [foco, focado, temContas])
  if (!temContas) return null
  const { conexoes, faturas, lancamentos } = banco.dados
  const varias = conexoes.length > 1
  return <section className="bc" ref={bloco} tabIndex={-1} aria-labelledby="bc-titulo">
    <header><div><h2 id="bc-titulo">Contas conectadas</h2><Demonstracao /></div>
      {conexoes.length < banco.opcoes.length && <button type="button" className="rg-acao" onClick={banco.conectar}><PiPlus aria-hidden="true" />Conectar outra</button>}</header>
    {conexoes.map(c => <div className="bc-conta" key={c.id}>
      <Selo icone={PiBankFill} tom="verde" />
      <div><b>{c.banco}</b><small>Atualizado em {quando(c.ultima_atualizacao)}</small></div>
      <div className="bc-acoes">
        <button type="button" className="fin-link" disabled={!!banco.ocupado} aria-label={'Atualizar ' + c.banco} onClick={() => banco.atualizar(c.id)}>
          <PiArrowsClockwise aria-hidden="true" />{banco.ocupado === c.id ? 'Buscando…' : 'Atualizar'}</button>
        <button type="button" className="fin-link" disabled={!!banco.ocupado} aria-label={'Desconectar ' + c.banco} onClick={() => banco.pedirSaida(c)}>
          <PiPlugs aria-hidden="true" />Desconectar</button>
      </div>
    </div>)}
    {faturas.length > 0 && <><h3>Faturas do cartão</h3>
      {faturas.map(f => <div className="bc-linha" key={f.id}><Selo icone={PiReceiptFill} tom="ambar" />
        <div><b>Vence em {curta(f.vencimento)}</b><small>{[situacao(f), varias && f.banco].filter(Boolean).join(', ')}</small></div>
        <b>{exibir(f.total_centavos)}</b></div>)}</>}
    <h3>Últimos lançamentos</h3>
    {lancamentos.slice(0, tudo ? undefined : 5).map(l => <div className="bc-linha" key={l.id}>
      <IconeRegistro item={{ tipo: l.direcao, nome: l.descricao, categoria: 'Outros' }} />
      <div><b>{l.descricao}</b><small>{[curta(l.data), naturezas[l.natureza], varias && l.banco, l.situacao === 'pendente' && 'pendente'].filter(Boolean).join(', ')}</small></div>
      <b className={l.direcao === 'entrada' ? 'fin-positivo' : undefined}>{l.direcao === 'entrada' ? '+ ' : '− '}{exibir(l.valor_centavos)}</b></div>)}
    {lancamentos.length > 5 && <button type="button" className="fin-link bc-mais" onClick={() => setTudo(!tudo)}>{tudo ? 'Mostrar menos' : 'Ver todos (' + lancamentos.length + ')'}</button>}
    <p>Dados de exemplo. Eles ficam separados e não entram nos seus totais.</p>
  </section>
}

export function JanelasBanco({ banco, navegar }) {
  const { tipo } = banco?.janela || {}
  if (!tipo) return null
  const comum = { fechar: banco.fechar, erro: banco.erro }
  const enviar = acao => e => {
    e.preventDefault()
    acao(new FormData(e.currentTarget))
  }
  if (tipo === 'autorizar') return <Janela key={tipo} {...comum} titulo="Autorizar a leitura da conta" acao="Continuar para o banco"
    salvar={enviar(f => banco.autorizar(f.has('aceite')))}>
    <div><Demonstracao /></div>
    <p>Você entra pelo site ou aplicativo do seu banco. O Teu Sócio nunca pede nem recebe a sua senha.</p>
    <div className="bc-lista"><h3>O que vamos guardar</h3><ul>
      {['Receitas e gastos', 'Transferências enviadas e recebidas', 'Compras no cartão e faturas'].map(t => <li key={t}><PiCheckCircleFill aria-hidden="true" />{t}</li>)}</ul></div>
    <div className="bc-lista" data-nao=""><h3>O que não guardamos</h3><ul>
      {['Senha e código de segurança', 'Saldo, limite e número do cartão ou da conta', 'CPF ou CNPJ de quem pagou ou recebeu'].map(t => <li key={t}><PiXCircle aria-hidden="true" />{t}</li>)}</ul></div>
    <p>O pacote de dados do banco inclui o saldo. Ele passa pela empresa que faz a conexão, e o Teu Sócio descarta essa informação.</p>
    <p>A conexão só lê: não faz Pix, pagamento nem transferência. Trazemos os últimos 90 dias e guardamos por até 13 meses. Ao desconectar, apagamos tudo o que foi importado.</p>
    <label className="bc-aceite"><input type="checkbox" name="aceite" required /><span>Autorizo o Teu Sócio a ler esses dados para organizar as minhas finanças.</span></label>
  </Janela>
  if (tipo === 'banco') return <EscolhaBanco key={tipo} {...{ banco, comum, enviar }} />
  if (tipo === 'pronto') return <Janela key={tipo} {...comum} titulo="Conta conectada" acao="Ver lançamentos"
    salvar={enviar(() => {
      banco.mostrar()
      navegar('bancos')
    })}>
    <div className="bc-pronto"><PiCheckCircleFill aria-hidden="true" />
      <p><b>{banco.janela.banco}</b> está ligado ao Teu Sócio. Os lançamentos e as faturas de exemplo já chegaram.</p></div>
  </Janela>
  return <Janela key={tipo} {...comum} titulo={'Desconectar ' + banco.janela.conexao.banco + '?'} acao="Desconectar e apagar" perigo salvar={enviar(banco.desconectar)}>
    <p>Vamos cancelar a autorização e apagar os lançamentos e as faturas que vieram dessa conta. O que você cadastrou à mão continua.</p>
  </Janela>
}

// Faz o papel do ambiente do banco na prévia. Na integração real, quem abre aqui é a janela do provedor.
function EscolhaBanco({ banco, comum, enviar }) {
  const livres = banco.opcoes.filter(b => !banco.dados.conexoes.some(c => c.itemId === b.id))
  const [escolhido, setEscolhido] = useState(livres[0]?.id)
  return <Janela {...comum} titulo="Banco de demonstração" acao="Autorizar no banco fictício" salvar={enviar(() => banco.concluir(escolhido))}>
    <p className="bc-aviso"><PiLockKeyFill aria-hidden="true" /><span>Aqui abriria o site ou aplicativo do seu banco. Nesta prévia o banco é inventado e nenhuma senha é pedida.</span></p>
    <Opcoes legenda="Qual conta você quer ligar?" nome="conta" modo="contas" valor={escolhido} mudar={setEscolhido} required
      opcoes={livres.map(b => [b.id, <><b>{b.nome}</b><small>{b.detalhe}</small></>, <PiBankFill key={b.id} aria-hidden="true" />])} />
  </Janela>
}
