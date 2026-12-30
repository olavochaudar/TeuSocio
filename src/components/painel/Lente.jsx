import { useLayoutEffect, useRef } from 'react'
import './estilos/Lente.css'

// Lente de vidro líquido: desliza até o item aberto do menu, estica no caminho e assenta.
// Em movimento vira vidro transparente, para o texto por baixo continuar legível; ao parar, fica verde-claro.
const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches
const medir = el => ({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight })
const px = c => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v + 'px']))

function caminho(de, para) {
  const dx = para.left - de.left, dy = para.top - de.top
  const deitado = Math.abs(dx) > Math.abs(dy)
  const folga = Math.min(Math.abs(deitado ? dx : dy) * .55, 96)
  // No meio do caminho a gota fica mais comprida e mais fina; na chegada, passa um pouco e volta.
  const gota = (t, longa, fina) => {
    const w = de.width + (para.width - de.width) * t, h = de.height + (para.height - de.height) * t
    const width = deitado ? w + folga * longa : w * fina, height = deitado ? h * fina : h + folga * longa
    return { left: de.left + dx * t + (w - width) / 2, top: de.top + dy * t + (h - height) / 2, width, height }
  }
  return [
    { ...px(de), easing: 'cubic-bezier(.5,0,.7,.6)' },
    { ...px(gota(.5, 1, .9)), offset: .38, easing: 'cubic-bezier(.2,.5,.3,1)' },
    { ...px(gota(1, -.07, 1.035)), offset: .74, easing: 'ease-in-out' },
    px(para),
  ]
}

export function Lente({ area }) {
  const cor = useRef(null)
  const vidro = useRef(null)
  const atual = useRef(null)

  useLayoutEffect(() => {
    const pecas = [cor.current, vidro.current]
    const menu = cor.current.parentElement
    function assentar(mover) {
      const alvo = menu.querySelector('[aria-current]')
      const para = alvo?.offsetWidth ? medir(alvo) : null
      const de = atual.current
      atual.current = para
      const anda = mover && de && para && (de.left !== para.left || de.top !== para.top) && !calmo()
      for (const peca of pecas) {
        peca.hidden = !para
        if (!para) continue
        Object.assign(peca.style, px(para))
        if (anda) {
          peca.getAnimations().forEach(a => a.cancel())
          peca.animate(caminho(de, para), { duration: 560 })
          peca.animate(peca === cor.current
            ? [{ opacity: 1 }, { opacity: .16, offset: .2 }, { opacity: .16, offset: .5 }, { opacity: 1, offset: .82 }, { opacity: 1 }]
            : [0, .2, .5, .82, 1].map((offset, i) => {
              const vidro = i === 1 || i === 2
              return {
                offset, backdropFilter: vidro ? 'blur(1.5px) saturate(1.8)' : 'blur(0px) saturate(1)',
                boxShadow: vidro ? 'inset 0 1px 2px #ffffff, inset 0 0 0 1px #009b6059, 0 6px 16px #009b6033' : 'inset 0 1px 2px #ffffff00, inset 0 0 0 1px #009b6000, 0 6px 16px #009b6000',
              }
            }), { duration: 560 })
        }
      }
    }
    assentar(true)
    // Grupo que abre, menu que encolhe ou tela que gira: a lente acompanha, sem animar.
    const olho = new ResizeObserver(() => assentar(false))
    olho.observe(menu)
    for (const filho of menu.children) if (!pecas.includes(filho)) olho.observe(filho)
    return () => olho.disconnect()
  }, [area])

  return <>
    <i ref={cor} className="lente lente-cor" aria-hidden="true" hidden />
    <i ref={vidro} className="lente lente-vidro" aria-hidden="true" hidden />
  </>
}
