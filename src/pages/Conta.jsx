// Assinatura e exclusão da conta. Fica no menu do perfil e também para quem está sem plano.
import { useEffect, useState } from 'react'
import { PiCreditCard, PiTrash } from 'react-icons/pi'
import { conferirSenha, temDuasEtapas } from '../auth'
import { avisoConta, dataLonga, PALAVRA, resumoDe } from '../acesso/conta'
import { avisoEspera, espera, limparFalhas, registrarFalha } from '../acesso/protecao'
import { useRobo } from '../acesso/useRobo'
import { produtos } from '../components/painel/regras/produtos'
import './Conta.css'

export function Conta({ fonte, usuario, aoMudar }) {
  const [estado, setEstado] = useState(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => {
    let ativo = true
    fonte.ler().then(e => { if (ativo) setEstado(e) }, e => { if (ativo) setErro(avisoConta(e)) })
    return () => { ativo = false }
  }, [fonte])

  // Devolve se deu certo. A tela só muda depois de reler o que ficou guardado.
  async function fazer(acao, texto) {
    if (ocupado) return false
    setOcupado(true)
    setErro('')
    setAviso('')
    try {
      await acao()
      const novo = await fonte.ler()
      setEstado(novo)
      aoMudar?.(novo)
      setAviso(texto)
      return true
    } catch (falha) {
      setErro(avisoConta(falha))
      return false
    } finally { setOcupado(false) }
  }

  return <div className="ct">
    <h1>Assinatura e conta</h1>
    {fonte.ficticia && <p className="ct-simulacao">Simulação para testar os botões. Nenhuma assinatura ou conta real é alterada.</p>}
    {erro && <p className="ct-erro" role="alert">{erro}</p>}
    {aviso && <p className="ct-aviso" role="status">{aviso}</p>}
    {!estado && !erro && <p role="status">Buscando sua assinatura…</p>}
    {estado?.assinaturas.map(a => <Assinatura key={a.ambiente} {...{ a, fonte, fazer, ocupado }} excluindo={!!estado.excluir_em} />)}
    {estado?.assinaturas.length === 0 && <section className="ct-cartao"><h2><PiCreditCard aria-hidden="true" />Assinatura</h2><p>Você não tem assinatura. Não há o que cancelar.</p></section>}
    {estado && <Excluir {...{ estado, fonte, usuario, fazer, ocupado }} />}
  </div>
}

function Assinatura({ a, fonte, fazer, ocupado, excluindo }) {
  const [perguntar, setPerguntar] = useState(false)
  const { emDia, cancelada, texto } = resumoDe(a)
  const nome = produtos[a.produto].nome
  return <section className="ct-cartao" aria-label={'Assinatura do ' + nome}>
    <h2><PiCreditCard aria-hidden="true" />{nome}</h2>
    <p>{texto}</p>
    {emDia && !cancelada && !perguntar && <button type="button" className="ct-botao" onClick={() => setPerguntar(true)}>Cancelar assinatura</button>}
    {emDia && !cancelada && perguntar && <div className="ct-pergunta">
      <p>Cancelar a assinatura do {nome}? Você continua com acesso até {dataLonga(a.valida_ate)}, e seus dados não são apagados.</p>
      <div className="ct-acoes">
        <button type="button" className="ct-botao cheio" disabled={ocupado} onClick={() => fazer(() => fonte.renovar(a.ambiente, false), 'Assinatura cancelada.').then(ok => ok && setPerguntar(false))}>{ocupado ? 'Cancelando…' : 'Sim, cancelar'}</button>
        <button type="button" className="ct-botao" disabled={ocupado} onClick={() => setPerguntar(false)}>Voltar</button>
      </div>
    </div>}
    {emDia && cancelada && !excluindo && <button type="button" className="ct-botao" disabled={ocupado} onClick={() => fazer(() => fonte.renovar(a.ambiente, true), 'Assinatura mantida.')}>Manter assinatura</button>}
  </section>
}

function Excluir({ estado, fonte, usuario, fazer, ocupado }) {
  const [aberto, setAberto] = useState(false)
  const [falha, setFalha] = useState('')
  const [conferindo, setConferindo] = useState(false)
  const robo = useRobo()
  const comSenha = !fonte.ficticia && usuario.identities?.some(i => i.provider === 'email')

  async function enviar(evento) {
    evento.preventDefault()
    if (ocupado || conferindo) return
    const { palavra, senha } = evento.currentTarget.elements
    if (palavra.value.trim().toUpperCase() !== PALAVRA) return setFalha('Digite ' + PALAVRA + ' para confirmar.')
    setFalha('')
    let pedir = fonte.excluir
    if (comSenha) {
      const falta = espera()
      if (falta) return setFalha(avisoEspera(falta))
      setConferindo(true)
      try {
        await robo.usar(t => conferirSenha(usuario.email, senha.value, t,
          // Com duas etapas, a entrada que só tem a senha não vale: o banco confere a entrada principal.
          temDuasEtapas(usuario) ? undefined : async recente => {
            const resposta = await fonte.excluir(recente).then(() => null, e => e)
            pedir = async () => { if (resposta) throw resposta }
          }))
        limparFalhas()
      } catch (e) {
        if (e?.code === 'invalid_credentials') registrarFalha()
        return setFalha(e?.code === 'invalid_credentials' ? 'A senha está incorreta.' : 'Não foi possível conferir a senha agora. Nada foi alterado.')
      } finally { setConferindo(false) }
    }
    if (await fazer(() => pedir(), 'Pedido de exclusão recebido.')) setAberto(false)
  }

  if (estado.excluir_em) return <section className="ct-cartao perigo" aria-labelledby="ct-excluir">
    <h2 id="ct-excluir"><PiTrash aria-hidden="true" />Exclusão marcada</h2>
    <p>Sua conta e seus dados serão apagados em <strong>{dataLonga(estado.excluir_em)}</strong>. Até lá, você pode usar a conta e desistir.</p>
    <button type="button" className="ct-botao cheio" disabled={ocupado} onClick={() => fazer(fonte.desistir, 'Exclusão cancelada. Seus dados continuam guardados. Se você tinha assinatura, confira acima se quer mantê-la.')}>Desistir da exclusão</button>
  </section>

  return <section className="ct-cartao perigo" aria-labelledby="ct-excluir">
    <h2 id="ct-excluir"><PiTrash aria-hidden="true" />Excluir conta e dados</h2>
    <p>Apaga sua conta e tudo o que está guardado nela, no Pessoal e na Empresa. Você tem 7 dias para desistir.</p>
    {!aberto && <button type="button" className="ct-botao vermelho" onClick={() => setAberto(true)}>Excluir minha conta e meus dados</button>}
    {aberto && <form className="ct-pergunta" onSubmit={enviar} method="post">
      <ul>
        <li>Serão apagados lançamentos, contas, metas, contatos, equipe, vendas e perfil.</li>
        <li>A assinatura é cancelada junto.</li>
        <li>Depois dos 7 dias, não dá para recuperar. Se quiser guardar seus lançamentos, exporte o extrato antes.</li>
        <li>Notas e recibos anexados ficam só no aparelho. Para apagá-los, limpe os dados do site no navegador.</li>
        <li>Se uma empresa cadastrou você na equipe dela, fale com essa empresa sobre aquele cadastro.</li>
      </ul>
      <label>Digite {PALAVRA} para confirmar<input name="palavra" autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={20} required /></label>
      {comSenha && <><input type="hidden" name="email" autoComplete="username" value={usuario.email} readOnly />
        <label>Sua senha<input type="password" name="senha" autoComplete="current-password" maxLength={200} required /></label></>}
      {falha && <p className="ct-erro" role="alert">{falha}</p>}
      {robo.campo}
      <div className="ct-acoes">
        <button className="ct-botao vermelho cheio" disabled={ocupado || conferindo}>{ocupado || conferindo ? 'Enviando…' : 'Excluir em 7 dias'}</button>
        <button type="button" className="ct-botao" disabled={ocupado || conferindo} onClick={() => { setFalha(''); setAberto(false) }}>Voltar</button>
      </div>
    </form>}
  </section>
}
