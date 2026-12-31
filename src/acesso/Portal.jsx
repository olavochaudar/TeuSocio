// Leva quem entrou ao produto certo. A tela só orienta: o banco é quem libera ou nega os dados.
import { lazy, Suspense, useEffect, useState } from 'react'
import { PiArrowRightBold, PiBriefcaseDuotone, PiUserDuotone } from 'react-icons/pi'
import { cliente as conexao, sessaoEncerrada } from '../auth'
import { produtos } from '../components/painel/regras/produtos'
import { moeda } from '../components/painel/regras/financas'
import { decidir } from './decidir'
import { lembrado } from './lembrete'
import { EsqueletoPainel as Espera } from '../components/Esqueleto'
import { buscarAmbientes, buscarPlanos, criarAmbiente, fonteNuvem } from './nuvem'
import '../components/acesso/LoginSocial.css'
import '../components/acesso/CriaçãoConta.css'
import { comConta, comTarefas } from './recursos'
import { contaNuvem } from './conta'
import { LinksLegais } from '../legal/Links'
import './Portal.css'

const Header = lazy(() => import('../components/painel/Header').then(m => ({ default: m.Header })))
const Conta = lazy(() => import('../pages/Conta').then(m => ({ default: m.Conta })))
const icones = { pf: PiUserDuotone, pj: PiBriefcaseDuotone }

export function Portal({ usuario, pagina, sair, aviso }) {
  const [ambientes, setAmbientes] = useState(null)
  const [fonte, setFonte] = useState(null)
  const [erro, setErro] = useState('')
  const [vez, setVez] = useState(0)
  const meta = usuario.user_metadata || {}
  const decisao = ambientes && decidir({ ambientes, pagina, lembrado: lembrado() || { pj: 'pj', pessoal: 'pf' }[meta.tipo_conta] })
  const { tela, produto: id, ambiente, leitura } = decisao || {}
  const produto = produtos[id]

  useEffect(() => {
    let ativo = true
    conexao.then(buscarAmbientes).then(async lista => {
      if (!lista.length && await sessaoEncerrada()) return
      if (ativo) setAmbientes(lista)
    })
      .catch(() => { if (ativo) setErro('Não foi possível carregar sua conta. Confira a internet e tente de novo.') })
    return () => { ativo = false }
  }, [usuario.id, vez])

  // O endereço sempre mostra o produto aberto.
  useEffect(() => {
    if (produto && window.location.pathname !== produto.rota) window.history.replaceState(null, '', produto.rota + window.location.hash)
  }, [produto])

  const ambienteId = tela === 'painel' ? ambiente.id : null
  useEffect(() => {
    if (!ambienteId) return
    let ativo = true
    conexao.then(cliente => fonteNuvem({ cliente, produto, ambiente, usuario, leitura })).then(f => { if (ativo) setFonte(f) })
      .catch(() => { if (ativo) setErro('Não foi possível carregar seus dados. Eles continuam guardados. Tente de novo.') })
    return () => { ativo = false }
    // Recarrega só quando muda o ambiente ou a pessoa, não a cada renovação da sessão.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ambienteId, usuario.id, leitura])

  if (erro) return <Cartao titulo="Algo deu errado" sair={sair}><p role="alert">{erro}</p>
    <button type="button" className="acao-conta" onClick={() => window.location.reload()}>Tentar de novo</button></Cartao>
  if (!decisao) return <Espera>Verificando acesso…</Espera>
  if (tela === 'escolher') return <Escolher ambientes={ambientes} sair={sair} />
  if (tela === 'sem-ambiente') return <Criar key={id} {...{ produto, meta, sair }} email={usuario.email} tem={ambientes[0] && produtos[ambientes[0].modalidade]} pronto={() => setVez(vez + 1)} />
  if (tela === 'sem-plano') return <Planos key={id} {...{ produto, sair, usuario }} outro={produtos[decisao.outro]} verificar={() => setVez(vez + 1)} />
  if (!fonte) return <Espera>Abrindo o {produto.nome}…</Espera>
  const outro = decisao.outro && { ...produtos[decisao.outro], href: produtos[decisao.outro].rota }
  return <Suspense fallback={<Espera>Abrindo o {produto.nome}…</Espera>}>
    <Header key={ambienteId} {...{ produto, fonte, outro, usuario, sair }}
      aviso={leitura ? 'Sua assinatura não está em dia. Você pode ver e exportar seus dados, mas não alterar.' : aviso} />
  </Suspense>
}

function Cartao({ titulo, sair, children }) {
  return <main className="tela-sessao"><section className="painel-sessao portal">
    <img className="portal-logo" src="/img/mascote.webp" alt="Teu Sócio" />
    <h1>{titulo}</h1>
    {children}
    {comTarefas && <a className="portal-link" href="/tarefa">Ver tarefas que recebi</a>}
    <button type="button" className="portal-sair" onClick={sair}>Sair da conta</button>
    <LinksLegais novaAba />
  </section></main>
}

function Escolher({ ambientes, sair }) {
  return <Cartao titulo="Qual você quer abrir?" sair={sair}>
    <p>São dois produtos separados. Os dados de um não aparecem no outro.</p>
    <div className="portal-opcoes">{Object.values(produtos).map(p => {
      const Icone = icones[p.id]
      const tem = ambientes.some(a => a.modalidade === p.id)
      return <a key={p.id} href={p.rota}><Icone aria-hidden="true" /><span><b>{p.nome}</b><small>{tem ? 'Abrir' : 'Conhecer o plano'}</small></span><PiArrowRightBold aria-hidden="true" /></a>
    })}</div>
  </Cartao>
}

function Criar({ produto, meta, email, tem, pronto, sair }) {
  const pj = produto.id === 'pj'
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  async function enviar(evento) {
    evento.preventDefault()
    const f = Object.fromEntries(new FormData(evento.currentTarget))
    setEnviando(true)
    setErro('')
    try {
      await criarAmbiente(await conexao, { modalidade: produto.id, nome: f.nome.trim() })
      pronto()
    } catch {
      setErro('Não foi possível criar agora. Tente de novo em instantes.')
      setEnviando(false)
    }
  }
  return <Cartao titulo={'Criar seu ' + produto.nome} sair={sair}>
    {tem && <p>O e-mail {email} tem o {tem.nome}. O {produto.nome} é outro produto, com plano e dados separados.</p>}
    <form className="portal-form" onSubmit={enviar}>
      <label>{pj ? 'Nome da empresa' : 'Seu nome'}<input name="nome" required maxLength={120} pattern=".*\S.*" autoComplete={pj ? 'organization' : 'name'} defaultValue={pj ? meta.empresa : meta.full_name || meta.name} /></label>
      {erro && <p className="erro-acesso" role="alert">{erro}</p>}
      <button className="acao-conta" disabled={enviando}>{enviando ? 'Criando…' : 'Continuar'} <PiArrowRightBold aria-hidden="true" /></button>
    </form>
    {tem && <a className="portal-link" href={tem.rota}>Voltar para o {tem.nome}</a>}
  </Cartao>
}

function Planos({ produto, outro, verificar, sair, usuario }) {
  const [conta, setConta] = useState(null)
  const [planos, setPlanos] = useState(null)
  useEffect(() => {
    let ativo = true
    conexao.then(c => buscarPlanos(c, produto.id)).then(l => { if (ativo) setPlanos(l) }).catch(() => { if (ativo) setPlanos([]) })
    return () => { ativo = false }
  }, [produto.id])
  return <Cartao titulo={'Plano do ' + produto.nome} sair={sair}>
    <p>Sua conta está criada. O painel abre quando a assinatura deste plano estiver ativa.</p>
    {!planos && <p role="status">Buscando planos…</p>}
    {planos?.length === 0 && <p>Os planos ainda não estão à venda. Enquanto isso, veja a demonstração.</p>}
    {planos?.map(p => <div className="portal-plano" key={p.codigo}><b>{p.nome}</b><strong>{moeda(p.preco_centavos)}<small> por mês</small></strong></div>)}
    <button type="button" className="acao-conta" onClick={verificar}>Verificar assinatura</button>
    <a className="portal-link" href={produto.demo}>Ver a demonstração</a>
    {outro && <a className="portal-link" href={outro.rota}>Ir para o {outro.nome}</a>}
    {conta ? <Suspense fallback={<p role="status">Abrindo…</p>}><Conta fonte={conta} usuario={usuario} /></Suspense>
      : comConta && <button type="button" className="portal-link" onClick={() => setConta(contaNuvem(conexao))}>Cancelar assinatura ou excluir conta</button>}
  </Cartao>
}
