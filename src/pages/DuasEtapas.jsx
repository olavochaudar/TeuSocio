// Verificação em duas etapas: pedir o código na entrada e ativar ou desativar no perfil.
import { useEffect, useState } from 'react'
import { PiArrowRightBold } from 'react-icons/pi'
import { avisoAuth, conferirCodigo, desativarFator, iniciarFator, listarFatores } from '../auth'
import { Inicio } from '../components/acesso/Inicio'
import './Login.css'
import './DuasEtapas.css'

function Codigo({ id }) {
  return <input id={id} name="codigo" className="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
    title="Os 6 números que aparecem no aplicativo" placeholder="000000" required />
}

export function Desafio({ usuario, sair }) {
  const fatores = usuario.factors.filter(f => f.factor_type === 'totp' && f.status === 'verified')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function conferir(evento) {
    evento.preventDefault()
    if (enviando) return
    const campo = evento.currentTarget.elements.codigo
    setEnviando(true)
    setErro('')
    let falha
    // Quem cadastrou dois aparelhos pode usar o código de qualquer um.
    for (const { id } of fatores) {
      try { await conferirCodigo(id, campo.value); return } catch (e) { falha = e }
      if (falha?.code !== 'mfa_verification_failed') break
    }
    setErro(avisoAuth(falha))
    campo.select()
    setEnviando(false)
  }

  return <Inicio>
    <form className="login-email" onSubmit={conferir} method="post" aria-labelledby="titulo-codigo">
      <h1 id="titulo-codigo">Digite o código</h1>
      <p>Abra o aplicativo autenticador no seu celular e digite os 6 números do Teu Sócio.</p>
      <label htmlFor="codigo-entrada">Código de 6 números</label>
      <Codigo id="codigo-entrada" />
      {erro && <p role="alert" className="erro-acesso">{erro}</p>}
      <button className="botao-acesso principal" disabled={enviando} type="submit">{enviando ? 'Conferindo…' : 'Confirmar'} <PiArrowRightBold aria-hidden="true" /></button>
      <div className="links-login"><button type="button" className="reenviar" onClick={sair}>Sair e usar outra conta</button></div>
    </form>
  </Inicio>
}

export function DuasEtapas() {
  const [ativos, setAtivos] = useState(null)
  const [novo, setNovo] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [remover, setRemover] = useState('')

  const buscar = () => listarFatores().then(l => setAtivos(l.filter(f => f.status === 'verified')))
  useEffect(() => { buscar().catch(e => setErro(avisoAuth(e))) }, [])

  async function fazer(acao) {
    if (ocupado) return
    setOcupado(true)
    setErro('')
    setAviso('')
    try { await acao() } catch (e) { setErro(avisoAuth(e)) } finally { setOcupado(false) }
  }
  function ativar(evento) {
    evento.preventDefault()
    const codigo = evento.currentTarget.elements.codigo.value
    fazer(async () => {
      await conferirCodigo(novo.id, codigo)
      setNovo(null)
      setAviso('Pronto. Na próxima entrada, vamos pedir o código do aplicativo.')
      await buscar()
    })
  }
  const desligar = id => fazer(async () => {
    await desativarFator(id)
    setRemover('')
    setAviso('Aparelho removido.')
    await buscar()
  })

  return <section className="fin-card fin-form duas-etapas" aria-labelledby="titulo-duas">
    <h2 id="titulo-duas">Verificação em duas etapas</h2>
    <p>Além da senha, a entrada pede um código do seu celular. Mesmo que alguém descubra sua senha, não consegue ver seus dados.</p>
    {ativos?.map(f => <div className="duas-aparelho" key={f.id}><span>{f.friendly_name || 'Autenticador'}</span>
      {remover === f.id
        ? <><button type="button" className="fin-btn" disabled={ocupado} onClick={() => desligar(f.id)}>Confirmar remoção</button><button type="button" className="duas-link" onClick={() => setRemover('')}>Cancelar</button></>
        : <button type="button" className="duas-link" onClick={() => setRemover(f.id)}>Remover</button>}
    </div>)}
    {novo && <form onSubmit={ativar} className="fin-form">
      <p>1. No aplicativo autenticador (Google Authenticator, Microsoft Authenticator ou outro), leia este código.</p>
      <img className="duas-qr" src={novo.totp.qr_code} alt="Código QR para o aplicativo autenticador" width="180" height="180" />
      <details><summary>Não consigo ler o código</summary><p>Digite esta chave no aplicativo: <code>{novo.totp.secret}</code></p></details>
      <label htmlFor="codigo-ativar">2. Digite os 6 números que apareceram</label>
      <Codigo id="codigo-ativar" />
      <button className="fin-btn" disabled={ocupado}>Ativar</button>
      <button type="button" className="duas-link" onClick={() => setNovo(null)}>Cancelar</button>
    </form>}
    {ativos && !novo && <button type="button" className="fin-btn" disabled={ocupado} onClick={() => fazer(async () => setNovo(await iniciarFator()))}>
      {ativos.length ? 'Adicionar outro aparelho' : 'Ativar'}</button>}
    {ativos?.length === 1 && <p>Cadastre um segundo aparelho. Se você perder o único, só o suporte consegue liberar a conta.</p>}
    {erro && <p role="alert">{erro}</p>}
    {aviso && <p role="status">{aviso}</p>}
  </section>
}
