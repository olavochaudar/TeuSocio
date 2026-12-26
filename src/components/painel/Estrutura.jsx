import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  PiArrowsDownUp, PiArrowsDownUpFill, PiBank, PiBankFill, PiBell, PiBellFill, PiCalendarDots, PiCalendarDotsFill, PiCaretDown, PiChartDonut,
  PiChartDonutFill, PiCheckSquare, PiCheckSquareFill, PiFileText, PiFileTextFill, PiForkKnife, PiForkKnifeFill, PiHouse, PiHouseFill, PiList,
  PiReceipt, PiReceiptFill, PiRepeat, PiRepeatFill, PiScales, PiScalesFill, PiSidebarSimple, PiSlidersHorizontal, PiSlidersHorizontalFill,
  PiSquaresFour, PiSquaresFourFill, PiStack, PiStackFill, PiTarget, PiTargetFill, PiX,
} from 'react-icons/pi'
import { MenuPerfil } from './MenuPerfil'
import './estilos/Header.css'

// O menu aberto ou fechado é lembrado neste navegador.
const CHAVE_MENU = 'teusocio:menu'
function menuFechado() {
  try { return localStorage.getItem(CHAVE_MENU) === 'fechado' } catch { return false }
}

const principais = [
  ['inicio', 'Visão geral', PiSquaresFour, PiSquaresFourFill],
  ['movimentos', 'Movimentações', PiArrowsDownUp, PiArrowsDownUpFill],
  ['agenda', 'CalenSócio', PiCalendarDots, PiCalendarDotsFill],
  ['automatico', 'Automático', PiRepeat, PiRepeatFill],
  ['alertas', 'Alertas', PiBell, PiBellFill],
]
const grupos = [
  { titulo: 'Dia a dia', links: [
    ['tarefas', 'Tarefas', PiCheckSquare, PiCheckSquareFill],
    ['cotidiano', 'Comida e transporte', PiForkKnife, PiForkKnifeFill],
    ['planejador', 'Planejar gastos', PiSlidersHorizontal, PiSlidersHorizontalFill],
  ] },
  { titulo: 'Carteira', fixo: true, links: [
    ['bancos', 'Contas e cartões', PiBank, PiBankFill],
    ['patrimonio', 'Ativos e passivos', PiScales, PiScalesFill],
  ] },
  { titulo: 'Planejamento', links: [
    ['contas', 'Contas a pagar', PiReceipt, PiReceiptFill],
    ['dividas', 'Dívidas e parcelas', PiStack, PiStackFill],
    ['orcamento', 'Orçamento', PiChartDonut, PiChartDonutFill],
    ['metas', 'Metas', PiTarget, PiTargetFill],
    ['relatorios', 'Relatórios', PiFileText, PiFileTextFill],
  ] },
]

const atalhos = [
  ['inicio', 'Início', PiHouse, PiHouseFill],
  ['movimentos', 'Extrato', PiArrowsDownUp, PiArrowsDownUpFill],
  ['agenda', 'Calendário', PiCalendarDots, PiCalendarDotsFill],
  ['contas', 'A pagar', PiReceipt, PiReceiptFill],
]

function Marca({ ir }) {
  return (
    <button className="ts-nav-marca" type="button" onClick={() => ir('inicio')} aria-label="Teu Sócio — visão geral">
      <img src="/img/logoteusocio.webp" alt="Teu Sócio" width="3256" height="920" />
    </button>
  )
}

function Menu({ area, ir, modulos, alertas, fechar, recolhido, alternar, dica }) {
  // Cada grupo segue a tela atual até a pessoa abrir ou fechar por conta própria.
  const [escolhas, setEscolhas] = useState({})
  const lista = useRef(null)
  // A tela aberta fica sempre à vista, mesmo com o menu rolado.
  useEffect(() => {
    lista.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }, [area])
  // Com o menu fechado, o nome aparece ao lado do ícone, com o mouse ou o teclado.
  const nomear = texto => recolhido ? {
    onMouseEnter: e => dica(texto, e.currentTarget), onMouseLeave: () => dica(null),
    onFocus: e => { if (e.currentTarget.matches(':focus-visible')) dica(texto, e.currentTarget) }, onBlur: () => dica(null),
  } : {}

  function link([id, titulo, Linha, Cheio]) {
    const Icone = area === id ? Cheio : Linha
    return (
      <button className="ts-nav-item" type="button" key={id} {...nomear(titulo)}
        aria-label={id === 'alertas' && alertas > 0 ? titulo + ', ' + alertas + (alertas === 1 ? ' aviso' : ' avisos') : undefined}
        aria-current={area === id ? 'page' : undefined} onClick={() => ir(id)}>
        <i aria-hidden="true"><Icone /></i> <span>{titulo}</span>
        {id === 'alertas' && alertas > 0 && <b className="ts-nav-conta-alertas">{alertas}</b>}
      </button>
    )
  }

  return (
    <div className="ts-nav-coluna">
      <div className="ts-nav-linha">
        {!recolhido && <Marca ir={ir} />}
        {alternar && <button type="button" className="ts-nav-icone" aria-expanded={!recolhido} aria-label={recolhido ? 'Abrir menu lateral' : 'Fechar menu lateral'}
          onClick={alternar} {...nomear('Abrir menu')}><PiSidebarSimple aria-hidden="true" /></button>}
        {fechar && <button type="button" className="ts-nav-icone" aria-label="Fechar menu" onClick={fechar}><PiX /></button>}
      </div>
      {modulos.includes('assistente') && (
        <button type="button" className="ts-nav-perguntar" aria-current={area === 'assistente' ? 'page' : undefined} {...nomear('Pergunte ao Sócio')}
          onClick={() => ir('assistente')}>
          <img src="/favicon.png" alt="" width="30" height="30" /> <span>Pergunte ao Sócio</span>
        </button>
      )}
      <nav aria-label="Menu principal" ref={lista}>
        {principais.filter(([id]) => id === 'inicio' || modulos.includes(id)).map(link)}
        {grupos.map(({ titulo, links, fixo }) => {
          const visiveis = links.filter(([id]) => modulos.includes(id))
          const aberto = recolhido || (escolhas[titulo] ?? (fixo || visiveis.some(([id]) => id === area)))
          return visiveis.length > 0 && (
            <div className="ts-nav-grupo" key={titulo}>
              {!recolhido && <button type="button" className="ts-nav-abrir" aria-expanded={aberto}
                onClick={() => setEscolhas({ ...escolhas, [titulo]: !aberto })}>
                {titulo} <PiCaretDown aria-hidden="true" />
              </button>}
              {aberto && visiveis.map(link)}
            </div>
          )
        })}
      </nav>
    </div>
  )
}

export function Estrutura({ previa, usuario, perfil, area, navegar, modulos = [], alertas, sair, children, aviso }) {
  const painel = useRef(null)
  const principal = useRef(null)
  const anterior = useRef(area)
  const [recolhido, setRecolhido] = useState(menuFechado)
  const [dica, setDica] = useState(null)
  const mostrarDica = (texto, alvo) => {
    const caixa = alvo?.getBoundingClientRect()
    setDica(texto && { texto, x: caixa.right + 12, y: caixa.top + caixa.height / 2 })
  }
  function alternar() {
    setDica(null)
    setRecolhido(!recolhido)
    try { localStorage.setItem(CHAVE_MENU, recolhido ? 'aberto' : 'fechado') } catch { /* sem armazenamento, vale só agora */ }
  }
  const fechar = () => painel.current?.close()

  // A tela nova já está pronta para o toque; só o aparecimento é suave.
  useLayoutEffect(() => {
    if (anterior.current === area) return
    anterior.current = area
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) principal.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
  }, [area])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 960px)')
    function aoRedimensionar() {
      if (desktop.matches) painel.current?.close()
    }
    desktop.addEventListener('change', aoRedimensionar)
    return () => desktop.removeEventListener('change', aoRedimensionar)
  }, [])

  function ir(id) {
    fechar()
    navegar(id)
    principal.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }

  const dock = atalhos.filter(([id]) => id === 'inicio' || modulos.includes(id))
  const posicao = dock.findIndex(([id]) => id === area)
  const propsMenu = { area, ir, modulos, alertas }
  const conta = <MenuPerfil {...{ usuario, perfil, previa, ir, sair }} ativo={area === 'perfil'} />

  return (
    <div className="ts-nav-layout" data-menu={recolhido ? 'fechado' : undefined}>
      <button type="button" className="ts-nav-pular" onClick={() => principal.current?.focus()}>Pular para o conteúdo</button>
      <aside className="ts-nav-lateral"><Menu {...propsMenu} {...{ recolhido, alternar }} dica={mostrarDica} /></aside>
      {dica && <span className="ts-nav-dica vidro" aria-hidden="true" style={{ left: dica.x, top: dica.y }}>{dica.texto}</span>}
      <header className="ts-nav-topo">
        <Marca ir={ir} />
        {conta}
        <button type="button" className="ts-nav-icone" aria-haspopup="dialog" aria-label="Abrir menu"
          onClick={() => painel.current?.showModal()}>
          <PiList aria-hidden="true" />
        </button>
      </header>
      <dialog className="ts-nav-gaveta" ref={painel} aria-label="Navegação"
        onClick={event => { if (event.target === event.currentTarget) fechar() }}>
        <Menu {...propsMenu} fechar={fechar} />
      </dialog>
      <main ref={principal} tabIndex={-1} className="ts-nav-principal">
        <div className="pf-lugar">{conta}</div>
        {previa && <p className="ts-demo"><b>Demonstração.</b> Os dados são fictícios e o que você mudar fica só neste aparelho.</p>}
        {aviso && <p className="ts-nav-aviso" role="alert">{aviso}</p>}
        {children}
      </main>
      <nav className="ts-dock" aria-label="Atalhos" style={{ '--n': dock.length, '--i': Math.max(0, posicao) }}>
        <i className="ts-dock-lente" aria-hidden="true" hidden={posicao < 0} />
        {dock.map(([id, texto, Linha, Cheio]) => {
          const Icone = area === id ? Cheio : Linha
          return <button key={id} aria-current={area === id ? 'page' : undefined} onClick={() => ir(id)}>
            <Icone aria-hidden="true" />{texto}
          </button>
        })}
      </nav>
    </div>
  )
}
