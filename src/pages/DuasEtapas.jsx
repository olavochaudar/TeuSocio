// Verificação em duas etapas: pedir o código na entrada e ativar ou desativar no perfil.
import { useEffect, useState } from 'react'
import { avisoAuth, conferirCodigo, desativarFator, iniciarFator, listarFatores } from '../auth'
import { CampoCodigo } from '../components/acesso/CampoCodigo'
import { TelaCodigo } from '../components/acesso/TelaCodigo'
import { Inicio } from '../components/acesso/Inicio'
import './DuasEtapas.css'

export function Desafio({ usuario, sair }) {
  const fatores = usuario.factors.filter(f => f.factor_type === 'totp' && f.status === 'verified')

  async function conferir(codigo) {
    let falha
    // Quem cadastrou dois aparelhos pode usar o código de qualquer um.
    for (const { id } of fatores) {
      try { return await conferirCodigo(id, codigo) } catch (e) { falha = e }
      if (falha?.code !== 'mfa_verification_failed') break
    }
    throw falha
  }

  return <TelaCodigo linha="Está no aplicativo autenticador do seu celular">
    <CampoCodigo id="codigo-entrada" rotulo="Código de 6 números do aplicativo autenticador" conferir={conferir} foco>
      {ocupado => <div className="codigo-acoes"><button type="button" className="codigo-link" disabled={ocupado} onClick={sair}>Sair e usar outra conta</button></div>}
    </CampoCodigo>
  </TelaCodigo>
}

function Cadastrar({ novo, ativado, cancelar }) {
  return <div className="fin-form">
    <p>1. No aplicativo autenticador (Google Authenticator, Microsoft Authenticator ou outro), leia este código.</p>
    <img className="duas-qr" src={novo.totp.qr_code} alt="Código QR para o aplicativo autenticador" width="180" height="180" />
    <details><summary>Não consigo ler o código</summary><p>Digite esta chave no aplicativo: <code>{novo.totp.secret}</code></p></details>
    <p>2. Digite os 6 números que apareceram. A conferência é automática.</p>
    <CampoCodigo key={novo.id} id="codigo-ativar" rotulo="Código de 6 números do aplicativo autenticador" conferir={c => conferirCodigo(novo.id, c)} pronto={ativado}>
      {ocupado => <button type="button" className="duas-link" disabled={ocupado} onClick={cancelar}>Cancelar</button>}
    </CampoCodigo>
  </div>
}

// Último passo do desbloqueio para quem ainda não tinha as duas etapas. O banco só libera os dados depois dele.
export function AtivarParaDesbloquear({ pronto, sair }) {
  const [novo, setNovo] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  async function comecar() {
    setOcupado(true)
    setErro('')
    try { setNovo(await iniciarFator()) } catch (e) { setErro(avisoAuth(e)) } finally { setOcupado(false) }
  }
  return <Inicio>
    <section className="duas-etapas duas-desbloquear" aria-labelledby="titulo-desbloquear">
      <h1 id="titulo-desbloquear">Falta um passo para desbloquear</h1>
      {novo ? <Cadastrar novo={novo} ativado={pronto} cancelar={() => setNovo(null)} /> : <>
        <p>O código do e-mail está certo. Agora ative a verificação em duas etapas. Nas próximas entradas, além da senha, vamos pedir o código do aplicativo autenticador do seu celular.</p>
        {erro && <p role="alert" className="erro-acesso">{erro}</p>}
        <button type="button" className="botao-acesso principal" disabled={ocupado} onClick={comecar}>{ocupado ? 'Abrindo…' : 'Ativar e desbloquear'}</button>
        <button type="button" className="duas-link" disabled={ocupado} onClick={sair}>Sair e fazer depois</button>
      </>}
    </section>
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
  const ativado = () => fazer(async () => {
    setNovo(null)
    setAviso('Pronto. Na próxima entrada, vamos pedir o código do aplicativo.')
    await buscar()
  })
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
    {novo && <Cadastrar novo={novo} ativado={ativado} cancelar={() => setNovo(null)} />}
    {ativos && !novo && <button type="button" className="fin-btn" disabled={ocupado} onClick={() => fazer(async () => setNovo(await iniciarFator()))}>
      {ativos.length ? 'Adicionar outro aparelho' : 'Ativar'}</button>}
    {ativos?.length === 1 && <p>Cadastre um segundo aparelho. Se você perder o único, só o suporte consegue liberar a conta.</p>}
    {erro && <p role="alert">{erro}</p>}
    {aviso && <p role="status">{aviso}</p>}
  </section>
}
