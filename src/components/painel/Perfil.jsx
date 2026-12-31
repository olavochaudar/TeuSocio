// Área do perfil: foto, dados da pessoa e ferramentas que aparecem no menu.
import { useEffect, useRef, useState } from 'react'
import { PiCamera, PiTrash, PiX } from 'react-icons/pi'
import { guardar } from './regras/dados'
import { ACEITOS, erroArquivo, fotoValida, LADO, mover, recorte } from './regras/foto'
import { LinksLegais } from '../../legal/Links'
import './estilos/Perfil.css'

const deRegistro = ['movimentos', 'patrimonio', 'bancos', 'dividas', 'contas', 'metas', 'orcamento']

export function Perfil({ dados, salvar, produto, nomes, ativos, lugar, usuario }) {
  const { perfil } = dados
  const [imagem, setImagem] = useState(null)
  const [erroFoto, setErroFoto] = useState('')
  const [erroDados, setErroDados] = useState('')
  const [erro, setErro] = useState('')
  const arquivo = useRef(null)
  const foto = fotoValida(perfil.foto)
  const email = perfil.email || usuario?.email
  const pj = produto.id === 'pj'

  function escolher(evento) {
    const escolhido = evento.target.files[0]
    evento.target.value = ''
    if (!escolhido) return
    const problema = erroArquivo(escolhido)
    setErroFoto(problema)
    if (problema) return
    const url = URL.createObjectURL(escolhido)
    const nova = new Image()
    nova.onload = () => { setImagem(nova); URL.revokeObjectURL(url) }
    nova.onerror = () => { setErroFoto('Não foi possível abrir essa foto. Tente outra.'); URL.revokeObjectURL(url) }
    nova.src = url
  }
  function usar(nova) {
    const falha = salvar({ ...dados, perfil: { ...perfil, foto: nova } }, 'Foto atualizada.')
    setErroFoto(falha)
    setImagem(null)
  }
  function remover() {
    const { foto: _foto, ...resto } = perfil
    setErroFoto(salvar({ ...dados, perfil: resto }, 'Foto removida.'))
  }
  function salvarDados(evento) {
    evento.preventDefault()
    const campos = Object.fromEntries([...new FormData(evento.currentTarget)].map(([k, v]) => [k, v.trim()]))
    if (!campos.nome) return setErroDados('Informe seu nome.')
    setErroDados(salvar({ ...dados, perfil: { ...perfil, ...campos } }, 'Dados salvos.'))
  }
  function salvarFerramentas(evento) {
    evento.preventDefault()
    const escolhidas = new FormData(evento.currentTarget).getAll('modulo')
    if (!escolhidas.length) return setErro('Escolha pelo menos uma ferramenta.')
    if (!escolhidas.some(k => deRegistro.includes(k))) return setErro('Mantenha uma ferramenta de registro ativa.')
    setErro(salvar({ ...dados, modulos: guardar(escolhidas, dados.modulos) }, 'Ferramentas salvas.'))
  }

  return <div className="pe">
    <h1>Meu perfil</h1>
    <section className="pe-capa" aria-label="Foto e nome">
      <button type="button" className="pe-foto" aria-label={foto ? 'Trocar foto' : 'Colocar foto'} onClick={() => arquivo.current.click()}>
        <img src={foto || '/img/socio-avatar.webp'} alt="" width="112" height="112" /><i aria-hidden="true"><PiCamera /></i>
      </button>
      <div className="pe-quem">
        <strong>{perfil.nome || 'Sócio'}</strong>
        <span>{pj && perfil.empresa ? perfil.empresa : produto.nome}</span>
        {email && <span>{email}</span>}
      </div>
      <div className="pe-acoes">
        <button type="button" className="fin-btn" onClick={() => arquivo.current.click()}><PiCamera aria-hidden="true" />{foto ? 'Trocar foto' : 'Colocar foto'}</button>
        {foto && <button type="button" className="pe-remover" onClick={remover}><PiTrash aria-hidden="true" />Remover</button>}
      </div>
      <input ref={arquivo} type="file" accept={ACEITOS.join()} hidden onChange={escolher} />
      {erroFoto && <p className="pe-erro" role="alert">{erroFoto}</p>}
    </section>
    <div className="fin-grid">
      <form className="fin-card fin-form" onSubmit={salvarDados}>
        <h2>Seus dados</h2>
        <label>Nome<input name="nome" autoComplete="name" maxLength={80} required defaultValue={perfil.nome} /></label>
        {pj && <label>Empresa<input name="empresa" autoComplete="organization" maxLength={80} defaultValue={perfil.empresa} /></label>}
        {email && <label>E-mail de login<input type="email" value={email} readOnly /><small>É o e-mail que você usa para entrar. Ele não muda por aqui.</small></label>}
        {erroDados && <p role="alert">{erroDados}</p>}
        <button className="fin-btn">Salvar dados</button>
        <p className="pe-nota">A foto e os dados ficam salvos {lugar} e valem só para o {produto.nome}. A foto é opcional.</p>
      </form>
      <form className="fin-card fin-form" onSubmit={salvarFerramentas}>
        <h2>Minhas ferramentas</h2>
        <p>Escolha o que aparece no menu e no painel. Ocultar uma ferramenta mantém os registros e os totais.</p>
        {Object.entries(nomes).map(([k, v]) => <label className="fin-toggle" key={k}>{v}
          <input type="checkbox" name="modulo" value={k} defaultChecked={ativos.includes(k)} />
        </label>)}
        {erro && <p role="alert">{erro}</p>}
        <button className="fin-btn">Salvar ferramentas</button>
      </form>
    </div>
    <LinksLegais novaAba />
    {imagem && <Recortar imagem={imagem} usar={usar} fechar={() => setImagem(null)} />}
  </div>
}

const setas = { ArrowLeft: [.05, 0], ArrowRight: [-.05, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }

function Recortar({ imagem, usar, fechar }) {
  const janela = useRef(null)
  const tela = useRef(null)
  const dedo = useRef(null)
  const [ajuste, setAjuste] = useState({ x: .5, y: .5, zoom: 1 })
  const { naturalWidth: l, naturalHeight: a } = imagem

  useEffect(() => { janela.current.showModal() }, [])
  useEffect(() => {
    const r = recorte(l, a, ajuste)
    const pincel = tela.current.getContext('2d')
    pincel.fillStyle = '#ffffff'
    pincel.fillRect(0, 0, LADO, LADO)
    pincel.imageSmoothingQuality = 'high'
    pincel.drawImage(imagem, r.x, r.y, r.lado, r.lado, 0, 0, LADO, LADO)
  }, [imagem, l, a, ajuste])

  function arrastar(e) {
    if (!dedo.current) return
    const { width } = tela.current.getBoundingClientRect()
    const dx = (e.clientX - dedo.current.x) / width, dy = (e.clientY - dedo.current.y) / width
    dedo.current = { x: e.clientX, y: e.clientY }
    setAjuste(v => mover(l, a, v, dx, dy))
  }
  const soltar = () => { dedo.current = null }

  return <dialog className="fin-modal pe-recorte" ref={janela} aria-labelledby="pe-titulo" onClose={fechar}>
    <div className="fin-form">
      <div className="fin-row"><h2 id="pe-titulo">Ajustar foto</h2>
        <button type="button" className="cp-fechar" aria-label="Fechar" onClick={() => janela.current.close()}><PiX /></button></div>
      <p>Arraste a foto para enquadrar.</p>
      <canvas ref={tela} width={LADO} height={LADO} tabIndex={0} role="img" aria-label="Foto enquadrada. Use as setas para mover."
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); dedo.current = { x: e.clientX, y: e.clientY } }}
        onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={soltar}
        onKeyDown={e => { if (setas[e.key]) { e.preventDefault(); setAjuste(v => mover(l, a, v, ...setas[e.key])) } }} />
      <label>Aproximar<input type="range" min="1" max="3" step="0.02" value={ajuste.zoom} onChange={e => setAjuste({ ...ajuste, zoom: +e.target.value })} /></label>
      <div className="cp-rodape"><button type="button" className="fin-btn" onClick={() => usar(tela.current.toDataURL('image/jpeg', .85))}>Usar esta foto</button></div>
    </div>
  </dialog>
}
