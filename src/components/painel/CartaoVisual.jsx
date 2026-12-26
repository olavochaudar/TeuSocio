import { useEffect, useId, useRef, useState } from 'react'
import { PiCaretDown, PiCheck, PiPlus } from 'react-icons/pi'
import { Marca } from './Marca'
import { fundo } from './regras/cores'
import { marcaDoBanco, nomeDe } from './regras/marcas'

// Representação ilustrativa: não mostra número, validade, código nem titular.
function Miniatura({ cartao }) {
  return <span className="cv-mini" style={fundo(cartao)} aria-hidden="true"><i /></span>
}

// A inclinação segue o mouse ou o dedo e volta ao lugar quando ele sai.
export function CartaoVisual({ cartao }) {
  const face = useRef(null)
  function inclinar(evento) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const caixa = evento.currentTarget.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (evento.clientX - caixa.left) / caixa.width))
    const y = Math.min(1, Math.max(0, (evento.clientY - caixa.top) / caixa.height))
    const estilo = face.current.style
    estilo.setProperty('--ry', (x - .5) * 20 + 'deg')
    estilo.setProperty('--rx', (.5 - y) * 16 + 'deg')
    estilo.setProperty('--lx', x * 100 + '%')
    estilo.setProperty('--ly', y * 100 + '%')
    face.current.dataset.ativo = ''
  }
  function soltar() {
    for (const nome of ['--rx', '--ry', '--lx', '--ly']) face.current.style.removeProperty(nome)
    delete face.current.dataset.ativo
  }
  return <div className="cv" onPointerMove={inclinar} onPointerDown={inclinar} onPointerLeave={soltar} onPointerUp={e => e.pointerType !== 'mouse' && soltar()} onPointerCancel={soltar}
    role="img" aria-label={'Cartão ilustrativo: ' + cartao.nome}>
    <div className="cv-face" ref={face} style={fundo(cartao)}>
      <div className="cv-topo"><Marca id={marcaDoBanco(cartao)} /><span>{cartao.nome}</span></div>
      <i className="cv-chip" />
      <div className="cv-base"><span>Cartão ilustrativo</span>{cartao.bandeira && <b>{nomeDe(cartao.bandeira)}</b>}</div>
    </div>
  </div>
}

export function SeletorCartao({ cartoes, atual, escolher, novo }) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)
  const botao = useRef(null)
  const lista = useRef(null)
  const id = useId()

  useEffect(() => {
    if (!aberto) return
    lista.current.querySelector('[aria-checked=true]')?.focus()
    const fora = evento => { if (!caixa.current?.contains(evento.target)) setAberto(false) }
    document.addEventListener('pointerdown', fora)
    return () => document.removeEventListener('pointerdown', fora)
  }, [aberto])

  function fechar(acao) {
    setAberto(false)
    botao.current.focus()
    acao?.()
  }
  function teclar(evento) {
    const opcoes = [...lista.current.querySelectorAll('button')]
    const i = opcoes.indexOf(document.activeElement)
    const destino = { ArrowDown: i + 1, ArrowUp: i - 1 + opcoes.length, Home: 0, End: opcoes.length - 1 }[evento.key]
    if (evento.key === 'Escape') { evento.preventDefault(); fechar() }
    else if (evento.key === 'Tab') setAberto(false)
    else if (destino != null) { evento.preventDefault(); opcoes[destino % opcoes.length].focus() }
  }
  return <div className="cv-seletor" ref={caixa}>
    <button type="button" className="cv-capsula vidro" ref={botao} aria-haspopup="menu" aria-expanded={aberto} aria-controls={id} aria-label={'Trocar conta ou cartão. Selecionado: ' + atual.nome}
      onClick={() => setAberto(!aberto)} onKeyDown={e => { if (e.key === 'ArrowDown' && !aberto) { e.preventDefault(); setAberto(true) } }}>
      <Miniatura cartao={atual} /><span>{atual.nome}<small>{atual.tipo === 'banco' ? 'Conta' : 'Cartão'}</small></span><PiCaretDown aria-hidden="true" /></button>
    {aberto && <div className="cv-menu vidro" id={id} role="menu" aria-label="Suas contas e cartões" ref={lista} onKeyDown={teclar}>
      {cartoes.map(c => <button type="button" key={c.id} role="menuitemradio" aria-checked={c.id === atual.id} tabIndex={-1} onClick={() => fechar(() => escolher(c.id))}>
        <Miniatura cartao={c} /><span><b>{c.nome}</b><small>{[c.tipo === 'banco' ? 'Conta' : 'Cartão', nomeDe(marcaDoBanco(c)) !== c.nome && nomeDe(marcaDoBanco(c)), c.bandeira && nomeDe(c.bandeira), c.area === 'negocio' ? 'Negócio' : 'Pessoal'].filter(Boolean).join(', ')}</small></span>
        {c.id === atual.id && <PiCheck aria-hidden="true" />}</button>)}
      <button type="button" role="menuitem" tabIndex={-1} className="cv-novo" onClick={() => fechar(novo)}><i><PiPlus aria-hidden="true" /></i><b>Adicionar conta ou cartão</b></button>
    </div>}
  </div>
}
