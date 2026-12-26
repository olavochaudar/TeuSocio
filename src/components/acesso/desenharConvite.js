// Coordenadas em pixels da ilustração. O recorte à esquerda mantém a manga fora da página.
export function desenhar(ctx, arte, progresso) {
  const suave = (a, b) => {
    const t = Math.min(1, Math.max(0, (progresso - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const mover = (x, y, angulo) => {
    ctx.translate(x, y)
    ctx.rotate(angulo)
    ctx.translate(-x, -y)
  }
  const recorte = (pontos, pintar) => {
    ctx.save()
    ctx.beginPath()
    pontos.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
    ctx.closePath()
    ctx.clip()
    pintar()
    ctx.restore()
  }

  ctx.save()
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.scale(ctx.canvas.width / 1000, ctx.canvas.height / 1320)
  ctx.translate(-46, 48)
  ctx.imageSmoothingQuality = 'high'
  const corpo = () => ctx.drawImage(arte, 0, 0, 980, 1254, 0, 0, 980, 1254)
  const abertas = () => ctx.drawImage(arte, 0, 1260, 600, 220, 0, 500, 600, 220)

  // O tronco e os pés ficam estáveis. A cabeça inclina levemente no encontro.
  recorte([[470,319],[636,319],[663,300],[677,263],[749,255],[753,281],[770,290],
    [980,280],[980,1254],[460,1254],[460,720],[628,620],[615,500],
    [585,566],[552,583],[517,567],[510,529],[470,500]], corpo)
  ctx.save()
  mover(706, 305, -.033 * (suave(.33,.52)-suave(.53,.78)))
  ctx.translate(756, 285)
  ctx.scale(-.81, .81)
  ctx.translate(-458, -380)
  recorte([[325,0],[715,0],[715,399],[580,399],[578,406],[548,418],
    [499,394],[458,376],[325,360]], () => {
    ctx.drawImage(arte, 0, 1490, 390, 425, 325, 0, 390, 425)
  })
  ctx.restore()

  // Antebraço articulado no cotovelo. As duas mãos compartilham o mesmo
  // ponto de contato enquanto o aperto sobe, desce e se acomoda.
  const encontro = suave(.045,.46)
  const angulo = -.075 * (1 - encontro)
    + .17 * (suave(.43,.555) - suave(.555,.685))
    - .055 * (suave(.555,.685) - suave(.685,.8))
    + .085 * (suave(.685,.8) - suave(.8,.97))
  ctx.save()
  mover(544, 551, angulo)
  const braco = [[280,530],[505,530],[537,512],[566,526],[582,553],[574,594],[550,710],[268,710]]
  const unidas = progresso >= .406
  if (unidas) {
    recorte(braco, corpo)
  } else {
    recorte([[245,530], ...braco.slice(1,-1), [245,710]], abertas)
  }

  // O punho esquerdo segue a mão. O cotovelo do visitante fica fora da tela.
  const dx = unidas ? 0 : -505 * (1 - encontro)
  ctx.translate(dx, 0)
  mover(275, 643, -.52 * angulo)
  recorte([[-1,500],[282,500],[282,607],[289,623],[282,661],[270,690],[-1,690]], corpo)
  if (!unidas) {
    recorte([[254,570],[303,570],[309,632],[306,659],[297,685],[254,685]], corpo)
    ctx.translate(209, 0)
    recorte([[91,601],[98,636],[93,683],[225,683],[225,556],[90,556]], abertas)
  }
  ctx.restore()
  ctx.restore()
}

// Anima só durante a rolagem, inclusive no Safari. A pose final é o fallback.
export function acompanharRolagem(canvas, url) {
  const contexto = canvas.getContext('2d')
  if (!contexto) return
  const arte = new Image()
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)')
  let quadro = 0
  let pronto = false
  let atual = null
  let alvo = 0
  let anterior = 0

  function renderizar(agora) {
    quadro = 0
    const dt = Math.min(50, agora - anterior)
    anterior = agora
    if (atual === null || reduzir.matches) atual = alvo
    atual += (alvo - atual) * (1 - Math.exp(-dt / 105))
    if (Math.abs(atual - alvo) < .001) atual = alvo
    desenhar(contexto, arte, atual)
    canvas.parentElement.classList.add('convite-pronto')
    if (atual !== alvo) quadro = requestAnimationFrame(renderizar)
  }

  function medir() {
    if (!pronto) return
    const {top, height} = canvas.getBoundingClientRect()
    if (!height) return
    const tela = window.innerHeight
    const visivel = tela - top
    const fim = Math.min(height, tela * .93)
    const inicio = Math.min(height * .51, fim * .51)
    const valor = reduzir.matches ? 1 : Math.min(1, Math.max(0, (visivel - inicio) / (fim - inicio)))
    if (valor === alvo && atual !== null) return
    alvo = valor
    if (!quadro) quadro = requestAnimationFrame(renderizar)
  }

  arte.onload = () => {
    pronto = true
    medir()
  }
  // Baixa a ilustração só quando a seção está perto de aparecer.
  const proximidade = new IntersectionObserver(entradas => {
    if (!entradas.some(entrada => entrada.isIntersecting)) return
    proximidade.disconnect()
    arte.src = url
  }, { rootMargin: '800px' })
  proximidade.observe(canvas)
  window.addEventListener('scroll', medir, { passive: true })
  window.addEventListener('resize', medir)
  reduzir.addEventListener('change', medir)
  const observador = new ResizeObserver(medir)
  observador.observe(canvas)
  return () => {
    arte.onload = null
    cancelAnimationFrame(quadro)
    observador.disconnect()
    proximidade.disconnect()
    reduzir.removeEventListener('change', medir)
    window.removeEventListener('scroll', medir)
    window.removeEventListener('resize', medir)
  }
}
