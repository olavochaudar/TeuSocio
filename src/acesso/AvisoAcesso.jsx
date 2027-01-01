// Aviso de segurança: outro aparelho na conta ou muitas tentativas com a senha errada.
import { useState } from 'react'
import { PiShieldWarningFill } from 'react-icons/pi'
import { reconhecerAcessos, sairDosOutros } from '../auth'
import { nomeAparelho } from './aparelho'
import './AvisoAcesso.css'

const quando = data => new Date(data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export function AvisoAcesso({ avisos, usuario, fechar }) {
  const [ocupado, setOcupado] = useState(false)
  const [protegido, setProtegido] = useState(false)
  const [erro, setErro] = useState('')
  const { aparelhos = [], tentativa, ate } = avisos
  const comSenha = usuario.identities?.some(i => i.provider === 'email')
  const noPainel = ['/pf', '/pj'].includes(window.location.pathname)

  async function fazer(acao, depois) {
    if (ocupado) return
    setOcupado(true)
    setErro('')
    try { await acao(); depois() } catch { setErro('Não foi possível concluir agora. Confira a internet e tente de novo.') } finally { setOcupado(false) }
  }

  if (protegido) return <section className="aa-aviso" role="alert" aria-labelledby="aa-titulo">
    <h2 id="aa-titulo"><PiShieldWarningFill aria-hidden="true" />{comSenha ? 'Agora troque sua senha' : 'Proteja sua conta do Google'}</h2>
    <p>Os outros aparelhos foram desconectados. {comSenha ? 'Quem souber a senha atual ainda consegue entrar, então crie uma nova agora.' : 'Troque também a senha da conta que você usa para entrar.'}</p>
    {comSenha && !noPainel && <p>Para trocar, saia da conta e toque em “Esqueci minha senha”.</p>}
    <div className="aa-acoes">
      {comSenha && noPainel && <button type="button" className="aa-forte" onClick={() => { window.location.hash = 'perfil'; fechar() }}>Ir para trocar a senha</button>}
      <button type="button" onClick={fechar}>Fechar</button>
    </div>
  </section>

  return <section className="aa-aviso" role="alert" aria-labelledby="aa-titulo">
    <h2 id="aa-titulo"><PiShieldWarningFill aria-hidden="true" />{aparelhos.length ? 'Foi você que entrou?' : 'Tentaram entrar na sua conta'}</h2>
    {aparelhos.length > 0 && <><p>Sua conta também está aberta em:</p>
      <ul>{aparelhos.map(a => <li key={a.id}><b>{nomeAparelho(a.navegador)}</b>, desde {quando(a.inicio)}</li>)}</ul></>}
    {tentativa && <p>Houve muitas tentativas com a senha errada em {quando(tentativa)}. Essas tentativas foram bloqueadas.</p>}
    {erro && <p role="status" className="aa-erro">{erro}</p>}
    <div className="aa-acoes">
      <button type="button" disabled={ocupado} onClick={() => fazer(() => reconhecerAcessos(ate), fechar)}>Fui eu</button>
      <button type="button" className="aa-forte" disabled={ocupado} onClick={() => fazer(async () => { await sairDosOutros(); await reconhecerAcessos(ate) }, () => setProtegido(true))}>Não fui eu</button>
    </div>
  </section>
}
