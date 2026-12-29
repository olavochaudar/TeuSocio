import { useEffect, useRef, useState } from 'react'
import './Abertura.css'

// Abertura: a câmera sai de dentro da gravata do mascote, o nome aparece ao lado dele
// e os dois vão para o lugar deles na tela de entrada, que sobe junto.
// Toca uma vez por aba. Tocar na tela ou usar Esc pula.
const CHAVE = 'teusocio:abertura'
const telas = ['', '/login', '/login-pj', '/pf', '/pj']

function primeiraVez() {
  if (!telas.includes(window.location.pathname.toLowerCase().replace(/\/$/, ''))) return false
  try {
    if (sessionStorage.getItem(CHAVE)) return false
    sessionStorage.setItem(CHAVE, '1')
    return true
  } catch {
    return false
  }
}
const tocar = primeiraVez()

const SAIDA = 'cubic-bezier(.16, 1, .3, 1)'
const TROCA = 'cubic-bezier(.65, 0, .2, 1)'

// O olho percebe zoom em proporção: diminuir sempre a mesma fração por quadro deixa o recuo uniforme.
function recuo(inicio) {
  return Array.from({ length: 31 }, (_, i) => {
    const t = i / 30
    const andou = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2
    return { transform: `scale(${inicio ** (1 - andou)})` }
  })
}

// Anima e avisa quando tudo terminou. `todas` guarda as animações para poder cancelar.
function animar(todas, lista) {
  const novas = lista.filter(([el]) => el).map(([el, quadros, opcoes]) => el.animate(quadros, { fill: 'both', easing: 'linear', ...opcoes }))
  todas.push(...novas)
  return Promise.all(novas.map(a => a.finished))
}

async function encenar(tela, todas) {
  const q = seletor => tela.querySelector(seletor)
  const [fundo, tinta, marca, mascote, nome] = ['.abertura-fundo', '.abertura-tinta', '.abertura-marca', '.marca-mascote', '.marca-nome'].map(q)

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return animar(todas, [[tela, { opacity: [1, 0] }, { delay: 1300, duration: 400 }]])
  }

  // O mascote começa sozinho no centro; depois abre espaço para o nome.
  const m = marca.getBoundingClientRect()
  const centro = m.width / 2 - mascote.getBoundingClientRect().width / 2
  await animar(todas, [
    [tinta, { opacity: [0, 1, 1, 0], offset: [0, .22, .4, 1] }, { duration: 780 }],
    [mascote, { opacity: [0, 1] }, { delay: 170, duration: 1 }],
    [mascote, recuo(Math.max(innerWidth, innerHeight) / m.height * 6), { delay: 170, duration: 1180 }],
    [marca, { transform: [`translateX(${centro}px)`, 'none'] }, { delay: 1300, duration: 750, easing: SAIDA }],
    [nome, { opacity: [0, 1], clipPath: ['inset(-10% 100% -10% 0)', 'inset(-10% -6% -10% 0)'], transform: ['translateX(-24px)', 'none'] }, { delay: 1360, duration: 750, easing: SAIDA }],
    [fundo, { opacity: [1, 1] }, { duration: 2550 }],
  ])

  // A letra do app muda as medidas da tela: espera por ela, mas só um instante.
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))])
  const destino = document.querySelector('.marca-inicio')
  if (!destino) return animar(todas, [[tela, { opacity: [1, 0] }, { duration: 350 }]])
  const d = destino.getBoundingClientRect()
  const folha = document.querySelector('.folha-inicio')
  await animar(todas, [
    [marca, { transform: ['none', `translate(${d.left - m.left}px, ${d.top - m.top}px) scale(${d.height / m.height})`] }, { duration: 800, easing: TROCA }],
    [destino, { opacity: [0, 0] }, { duration: 800, fill: 'none' }],
    [fundo, { opacity: [1, 0] }, { delay: 120, duration: 560 }],
    [document.querySelector('.foto-inicio img'), { transform: ['scale(1.14)', 'none'] }, { duration: 1100, easing: SAIDA, fill: 'backwards' }],
    [folha, { transform: ['translateY(48px)', 'none'], opacity: [0, 1] }, { delay: 380, duration: 620, easing: SAIDA, fill: 'backwards' }],
  ].filter(([el]) => el))
}

export function Abertura() {
  const [aberta, setAberta] = useState(tocar)
  const [prontas, setProntas] = useState(0)
  const tela = useRef(null)
  const pronta = prontas >= 2

  // Internet lenta não segura ninguém: sem as imagens em 2,5 segundos, a entrada aparece.
  useEffect(() => {
    if (!aberta || pronta) return
    const limite = setTimeout(() => setAberta(false), 2500)
    return () => clearTimeout(limite)
  }, [aberta, pronta])

  useEffect(() => {
    if (!aberta || !pronta) return
    const todas = []
    let ativa = true
    const fechar = () => { if (ativa) setAberta(false) }
    encenar(tela.current, todas).then(fechar, fechar)
    // Pular ou terminar devolve a tela de entrada ao normal.
    return () => { ativa = false; todas.forEach(a => a.cancel()) }
  }, [aberta, pronta])

  useEffect(() => {
    if (!aberta) return
    const pular = evento => { if (evento.key === 'Escape') setAberta(false) }
    window.addEventListener('keydown', pular)
    return () => window.removeEventListener('keydown', pular)
  }, [aberta])

  if (!aberta) return null
  const imagem = { alt: '', onLoad: () => setProntas(n => n + 1), onError: () => setAberta(false) }
  return (
    <button ref={tela} type="button" className={'abertura' + (pronta ? ' tocando' : '')} aria-label="Pular abertura" onClick={() => setAberta(false)}>
      <span className="abertura-fundo" />
      <span className="abertura-marca">
        <img {...imagem} className="marca-mascote" src="/img/abertura.webp" width="461" height="654" fetchPriority="high" />
        <img {...imagem} className="marca-nome" src="/img/abertura-nome.webp" width="694" height="132" fetchPriority="high" />
      </span>
      <span className="abertura-tinta" />
    </button>
  )
}
