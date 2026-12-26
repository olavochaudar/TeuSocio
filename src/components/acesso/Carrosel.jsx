import { useRef, useState } from 'react'
import { PiCaretLeftBold, PiCaretRightBold } from 'react-icons/pi'
import './Carrosel.css'

const banners = [
  { nome: '1-bolo', titulo: 'Quanto cobrar por esse bolo?' },
  { nome: '2-viagem', titulo: 'Já dá pra marcar as férias?' },
  { nome: '3-loja', titulo: 'Frete grátis vale a pena?' },
  { nome: '4-mercado', titulo: 'Dá pra levar tudo da lista?' },
]

export const Carrosel = () => {
  const faixa = useRef(null)
  const arraste = useRef(null)
  const [ativo, setAtivo] = useState(0)

  function irPara(indice) {
    const destino = (indice + banners.length) % banners.length
    faixa.current.scrollTo({ left: destino * faixa.current.clientWidth })
  }

  function navegar(evento) {
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return
    evento.preventDefault()
    irPara(ativo + (evento.key === 'ArrowRight' ? 1 : -1))
  }

  function atualizarAtivo({ currentTarget: elemento }) {
    if (!elemento.clientWidth) return
    const indice = Math.round(elemento.scrollLeft / elemento.clientWidth)
    setAtivo(Math.max(0, Math.min(indice, banners.length - 1)))
  }

  // No celular, o navegador continua responsável pelo gesto de deslizar.
  function iniciarArraste(evento) {
    if (evento.pointerType !== 'mouse' || evento.button !== 0) return
    const elemento = evento.currentTarget
    elemento.setPointerCapture(evento.pointerId)
    arraste.current = { x: evento.clientX, esquerda: elemento.scrollLeft, indice: ativo }
    elemento.classList.add('arrastando')
  }

  function moverArraste(evento) {
    if (!arraste.current || !evento.currentTarget.hasPointerCapture(evento.pointerId)) return
    const { esquerda, x } = arraste.current
    evento.currentTarget.scrollLeft = esquerda + x - evento.clientX
  }

  function finalizarArraste(evento) {
    if (!arraste.current) return
    const elemento = evento.currentTarget
    const { x, indice } = arraste.current
    const distancia = evento.type === 'pointerup' ? x - evento.clientX : 0
    arraste.current = null
    elemento.classList.remove('arrastando')
    irPara(Math.abs(distancia) > 48 ? indice + Math.sign(distancia) : indice)
  }

  return (
    <section
      className="carrossel"
      aria-label="Dicas do Teu Sócio"
      aria-roledescription="carrossel"
      onKeyDown={navegar}
    >
      <div
        className="carrossel-faixa"
        ref={faixa}
        tabIndex={0}
        onScroll={atualizarAtivo}
        onPointerDown={iniciarArraste}
        onPointerMove={moverArraste}
        onPointerUp={finalizarArraste}
        onLostPointerCapture={finalizarArraste}
      >
        {banners.map((banner, indice) => (
          <picture
            key={banner.nome}
            className="carrossel-slide"
            style={{
              '--fundo-desktop': `url("/img/${banner.nome}-Desktop.webp")`,
              '--fundo-mobile': `url("/img/${banner.nome}-Mobile.webp")`,
            }}
          >
            <source
              media="(max-width: 767px)"
              srcSet={`/img/${banner.nome}-Mobile.webp`}
            />
            <img
              loading={indice ? 'lazy' : 'eager'}
              fetchPriority={indice ? 'auto' : 'high'}
              src={`/img/${banner.nome}-Desktop.webp`}
              alt={banner.titulo}
              draggable={false}
            />
          </picture>
        ))}
      </div>

      <div className="carrossel-controles">
        <button type="button" aria-label="Banner anterior" onClick={() => irPara(ativo - 1)}>
          <PiCaretLeftBold aria-hidden="true" />
        </button>
        {banners.map((banner, indice) => (
          <button
            key={banner.nome}
            type="button"
            className="carrossel-indicador"
            aria-label={banner.titulo}
            aria-current={ativo === indice ? 'true' : undefined}
            onClick={() => irPara(indice)}
          />
        ))}
        <button type="button" aria-label="Próximo banner" onClick={() => irPara(ativo + 1)}>
          <PiCaretRightBold aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
