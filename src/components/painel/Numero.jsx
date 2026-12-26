import { useLayoutEffect, useRef } from 'react'
import { moeda } from './regras/financas'

const DURACAO = 550
const centavos = texto => /^-?R\$\s[\d.]+,\d\d$/.test(texto) ? Number(texto.replace(/[^\d-]/g, '')) : null

// Conta do valor anterior até o novo. Escreve direto no texto, sem redesenhar a tela a cada passo.
// Com movimento reduzido, aba escondida ou valor oculto, mostra logo o valor final.
export function Numero({ children }) {
  const alvo = useRef(null)
  const anterior = useRef(0)
  useLayoutEffect(() => {
    const no = alvo.current
    const fim = centavos(children)
    const inicio = anterior.current
    anterior.current = fim
    if (fim == null || inicio == null || inicio === fim || document.hidden || matchMedia('(prefers-reduced-motion:reduce)').matches) return
    let quadro, partida
    let mostrado = inicio
    const passo = agora => {
      partida ??= agora
      const t = Math.min(1, (agora - partida) / DURACAO)
      mostrado = Math.round(inicio + (fim - inicio) * (1 - (1 - t) ** 3))
      no.textContent = t === 1 ? children : moeda(mostrado)
      if (t < 1) quadro = requestAnimationFrame(passo)
    }
    no.textContent = moeda(inicio)
    quadro = requestAnimationFrame(passo)
    // Se o navegador pausar os quadros, o valor certo aparece mesmo assim.
    const garantia = setTimeout(() => { cancelAnimationFrame(quadro); mostrado = fim; no.textContent = children }, DURACAO + 400)
    return () => {
      cancelAnimationFrame(quadro)
      clearTimeout(garantia)
      no.textContent = children
      // Interrompido no meio, o próximo valor continua de onde este parou.
      anterior.current = mostrado
    }
  }, [children])
  return <span ref={alvo}>{children}</span>
}
