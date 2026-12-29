// Segurança da conta, no perfil: duas etapas, senha, aparelhos conectados e saída automática.
import { useEffect, useState } from 'react'
import { avisoAuth, conferirSenha, encerrarAparelho, listarAparelhos, sairDosOutros, trocarSenha } from '../auth'
import { nomeAparelho } from '../acesso/aparelho'
import { avisoEspera, erroSenha, espera, limparFalhas, REGRA_SENHA, registrarFalha } from '../acesso/protecao'
import { ligarSaida, saiSozinho } from '../acesso/ocioso'
import { useRobo } from '../acesso/useRobo'
import { DuasEtapas } from './DuasEtapas'

const quando = data => new Date(data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export function Seguranca({ usuario }) {
  const [versao, setVersao] = useState(0)
  return <>
    <DuasEtapas />
    <TrocarSenha usuario={usuario} trocada={() => setVersao(v => v + 1)} />
    <Aparelhos key={versao} />
    <SairSozinho />
  </>
}

function TrocarSenha({ usuario, trocada }) {
  const [aberto, setAberto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const robo = useRobo()
  // Quem entra só por rede social não tem senha para trocar aqui.
  if (!usuario.identities?.some(i => i.provider === 'email')) return null

  async function salvar(evento) {
    evento.preventDefault()
    if (enviando) return
    const { atual, nova, repetir } = evento.currentTarget.elements
    const falta = espera()
    const problema = (falta && avisoEspera(falta)) || erroSenha(nova.value, { email: usuario.email, nome: usuario.user_metadata?.full_name }) ||
      (nova.value !== repetir.value && 'As senhas não coincidem.') || (nova.value === atual.value && 'Escolha uma senha diferente da atual.')
    if (problema) return setErro(problema)
    setEnviando(true)
    setErro('')
    try {
      try {
        await robo.usar(t => conferirSenha(usuario.email, atual.value, t))
      } catch (falha) {
        if (falha?.code !== 'invalid_credentials') throw falha
        registrarFalha()
        return setErro('A senha atual está incorreta.')
      }
      const saiu = await trocarSenha(nova.value, atual.value)
      limparFalhas()
      setAviso(saiu ? 'Senha trocada. Os outros aparelhos vão precisar entrar de novo.' : 'Senha trocada, mas não foi possível desconectar os outros aparelhos agora.')
      setAberto(false)
      trocada()
    } catch (falha) {
      setErro(avisoAuth(falha))
    } finally {
      setEnviando(false)
    }
  }

  return <section className="fin-card fin-form duas-etapas" aria-labelledby="titulo-trocar">
    <h2 id="titulo-trocar">Senha</h2>
    {!aberto && <><p>Ao trocar, os outros aparelhos saem da sua conta.</p>
      <button type="button" className="fin-btn" onClick={() => { setAviso(''); setAberto(true) }}>Trocar senha</button></>}
    {aberto && <form className="fin-form" onSubmit={salvar} method="post">
      <input type="hidden" name="email" autoComplete="username" value={usuario.email} readOnly />
      <label>Senha atual<input type="password" name="atual" autoComplete="current-password" maxLength={200} required /></label>
      <p id="regra-nova">{REGRA_SENHA}</p>
      <label>Nova senha<input type="password" name="nova" autoComplete="new-password" aria-describedby="regra-nova" required /></label>
      <label>Repita a nova senha<input type="password" name="repetir" autoComplete="new-password" required /></label>
      {erro && <p role="alert">{erro}</p>}
      {robo.campo}
      <button className="fin-btn" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar nova senha'}</button>
      <button type="button" className="duas-link" onClick={() => { setErro(''); setAberto(false) }}>Cancelar</button>
    </form>}
    {aviso && <p role="status">{aviso}</p>}
  </section>
}

function Aparelhos() {
  const [lista, setLista] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const falhou = () => setErro('Não foi possível concluir agora. Tente de novo em instantes.')
  useEffect(() => {
    let ativo = true
    listarAparelhos().then(l => { if (ativo) setLista(l) }).catch(() => { if (ativo) falhou() })
    return () => { ativo = false }
  }, [])

  async function fazer(acao, texto) {
    if (ocupado) return
    setOcupado(true)
    setErro('')
    setAviso('')
    try {
      await acao()
      setLista(await listarAparelhos())
      setAviso(texto)
    } catch { falhou() } finally { setOcupado(false) }
  }

  return <section className="fin-card fin-form duas-etapas" aria-labelledby="titulo-aparelhos">
    <h2 id="titulo-aparelhos">Aparelhos conectados</h2>
    <p>Não reconhece algum? Desconecte e troque sua senha.</p>
    {!lista && !erro && <p role="status">Buscando aparelhos…</p>}
    {lista?.map(a => <div className="duas-aparelho" key={a.id}>
      <span><b>{nomeAparelho(a.navegador)}</b><br /><small>{a.atual ? 'Este aparelho' : 'Entrou em ' + quando(a.inicio) + ', último uso em ' + quando(a.uso)}</small></span>
      {!a.atual && <button type="button" className="duas-link" disabled={ocupado} aria-label={'Desconectar ' + nomeAparelho(a.navegador)}
        onClick={() => fazer(() => encerrarAparelho(a.id), 'Aparelho desconectado.')}>Desconectar</button>}
    </div>)}
    {lista?.length > 1 && <button type="button" className="fin-btn" disabled={ocupado}
      onClick={() => fazer(sairDosOutros, 'Só este aparelho continua conectado.')}>Desconectar todos os outros</button>}
    {erro && <p role="alert">{erro}</p>}
    {aviso && <p role="status">{aviso}</p>}
  </section>
}

function SairSozinho() {
  const [ligado, setLigado] = useState(() => saiSozinho())
  return <section className="fin-card fin-form duas-etapas" aria-labelledby="titulo-sair">
    <h2 id="titulo-sair">Computador dividido</h2>
    <p>Ligue se outras pessoas usam este aparelho. A conta sai sozinha depois de 30 minutos sem uso.</p>
    <label className="fin-toggle">Sair sozinho neste aparelho
      <input type="checkbox" checked={ligado} onChange={e => { const v = e.target.checked; if (ligarSaida(v)) setLigado(v) }} /></label>
  </section>
}
