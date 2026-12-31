import { useEffect, useId, useRef, useState } from 'react'
import { PiArrowsLeftRight, PiCaretDown, PiCreditCard, PiSignOut, PiUserCircle } from 'react-icons/pi'
import { fotoValida } from './regras/foto'

const mascote = '/img/socio-avatar.webp'

// Perfil no alto da tela: foto, área do perfil e saída da conta.
export function MenuPerfil({ produto, outro, lugar, usuario, perfil, ativo, previa, ir, sair, temConta }) {
  const [aberto, setAberto] = useState(false)
  const [semFoto, setSemFoto] = useState(false)
  const caixa = useRef(null)
  const botao = useRef(null)
  const id = useId()
  const dados = usuario?.user_metadata
  const email = perfil?.email || usuario?.email
  const nome = perfil?.nome || dados?.full_name || email?.split('@')[0] || 'Sócio'
  const foto = fotoValida(perfil?.foto) || !semFoto && (dados?.avatar_url || dados?.picture) || mascote

  useEffect(() => {
    if (!aberto) return
    const fora = evento => { if (!caixa.current?.contains(evento.target)) setAberto(false) }
    const tecla = evento => {
      if (evento.key !== 'Escape') return
      setAberto(false)
      botao.current?.focus()
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('focusin', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('focusin', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [aberto])

  const escolher = acao => () => { setAberto(false); acao() }
  const imagem = <img src={foto} alt="" width="36" height="36" referrerPolicy="no-referrer" onError={() => setSemFoto(true)} />
  return <div className="pf-menu" ref={caixa}>
    <button type="button" className="pf-botao vidro" ref={botao} aria-label={'Abrir perfil de ' + nome} aria-expanded={aberto} aria-controls={id}
      onClick={() => setAberto(!aberto)}>{imagem}<PiCaretDown aria-hidden="true" /></button>
    {aberto && <div className="pf-lista vidro" id={id}>
      <div className="pf-quem">{imagem}<div><strong>{nome}</strong><small>{produto.nome}</small>{email && <small>{email}</small>}</div></div>
      <button type="button" aria-current={ativo === 'perfil' ? 'page' : undefined} onClick={escolher(() => ir('perfil'))}><PiUserCircle aria-hidden="true" />Meu perfil</button>
      {temConta && <button type="button" aria-current={ativo === 'conta' ? 'page' : undefined} onClick={escolher(() => ir('conta'))}><PiCreditCard aria-hidden="true" />Assinatura e conta</button>}
      {outro && <button type="button" onClick={() => window.location.assign(outro.href)}><PiArrowsLeftRight aria-hidden="true" />Ir para {outro.nome}</button>}
      <button type="button" onClick={escolher(sair)}><PiSignOut aria-hidden="true" />{previa ? 'Sair da demonstração' : 'Sair da conta'}</button>
      <p>{previa ? 'Demonstração. ' : ''}Seus registros ficam salvos {lugar}.</p>
    </div>}
  </div>
}
