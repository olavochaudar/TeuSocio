import { useEffect, useRef } from 'react'
import { PiArrowRightBold } from 'react-icons/pi'
import { Carrosel } from './Carrosel'
import { ConviteSocio } from './ConviteSocio'
import './Cadastro.css'

const movimentoMobile = '(max-width: 767px) and (prefers-reduced-motion: no-preference)'

function animarIlustracao(card) {
  if (!window.matchMedia(movimentoMobile).matches) return

  card.querySelector('img')?.animate?.(
    [
      { transform: 'none' },
      { transform: 'translateY(-6px) rotate(-3deg) scale(1.04)', offset: 0.4 },
      { transform: 'none' },
    ],
    { duration: 450, easing: 'ease-out' },
  )
}

export const Cadastro = () => {
  const listaCards = useRef(null)

  useEffect(() => {
    if (!window.IntersectionObserver) return

    const observador = new IntersectionObserver((entradas) => {
      for (const { target, intersectionRatio } of entradas) {
        if (intersectionRatio < 0.2 || !window.matchMedia(movimentoMobile).matches) continue

        target.animate?.(
          [
            { opacity: 0.55, transform: 'translateY(18px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 420, easing: 'ease-out' },
        )
        animarIlustracao(target)
      }
    }, { threshold: 0.2 })

    for (const card of listaCards.current.children) observador.observe(card)
    return () => observador.disconnect()
  }, [])

  const cards = [
    {
      id: 1,
      imagem: '/img/cards/financas.webp',
      titulo: 'Organize suas finanças',
      descricao: 'Veja quanto entrou, quanto saiu e o que sobrou no mês.'
    },
    {
      id: 2,
      imagem: '/img/cards/negocio.webp',
      titulo: 'Gerencie seu negócio',
      descricao: 'Compare suas vendas com os custos e veja quanto ficou de lucro.'
    },
    {
      id: 3,
      imagem: '/img/cards/futuro.webp',
      titulo: 'Planeje seu futuro',
      descricao: 'Defina uma meta e veja quanto falta para alcançá-la.'
    },
  ]
  return (
    <main>
      <Carrosel />

      <div className='container-cadastro'>
        <div className='buttons-cadastro'>
          <img src="/icones/cadeado.webp" className="cadeado-acesso" alt="" width="26" height="26" />
          <p>Já é sócio? <a href="/">Entrar na minha conta</a></p>
          <a className="acesso-mobile" href="/">
            Entrar na minha conta
            <PiArrowRightBold aria-hidden="true" />
          </a>
        </div>
        <div>
          <div className='text-cds'>
            <h1>
              <span className="titulo-desktop">Agora, pra você que ainda <span className='text-decoration'> não é nosso Sócio</span></span>
              <span className="titulo-mobile">Ainda não é sócio?</span>
            </h1>
            <h3>Temos a plataforma perfeita para você, empreendedor, ou para você que quer apenas se organizar diariamente</h3>
          </div>

          <div>
            {/* Cards */}
            <ol ref={listaCards} className='cards-cadastro' role='list'>
              {cards.map((card) => (
                <li key={card.id} onPointerUp={(event) => animarIlustracao(event.currentTarget)}>
                  <img src={card.imagem} alt="" width="128" height="128" loading="lazy" />
                  <h2>{card.titulo}</h2>
                  <p>{card.descricao}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <ConviteSocio />
      </div>

    </main >
  )
}
