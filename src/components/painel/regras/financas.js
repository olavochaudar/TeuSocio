const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function valorEmCentavos(texto) {
  if (typeof texto !== 'string') return null
  const partes = /^(?:R\$[ \u00a0]*)?(\d+|[1-9]\d{0,2}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(texto.trim())
  if (!partes) return null

  const [, reais, fracao = ''] = partes
  const centavos = Number(reais.replaceAll('.', '') + fracao.padEnd(2, '0'))
  return Number.isSafeInteger(centavos) && centavos > 0 ? centavos : null
}

// Saldo pode ser zero ou negativo; o sinal de menos vem na frente.
export function saldoEmCentavos(texto) {
  const limpo = texto.trim().replace('−', '-')
  const semSinal = limpo.replace(/^-\s*/, '')
  const valor = /^0+(,0{1,2})?$/.test(semSinal) ? 0 : valorEmCentavos(semSinal)
  return valor && limpo.startsWith('-') ? -valor : valor
}

// Centavos no formato que a pessoa digita: 12550 vira 125,50.
export const decimal = v => v == null ? '' : (v / 100).toFixed(2).replace('.', ',')

export function moeda(centavos) {
  if (!Number.isSafeInteger(centavos)) throw new RangeError('Valor inválido em centavos.')
  // A string decimal preserva o último centavo mesmo em valores altos.
  const digitos = Math.abs(centavos).toString().padStart(3, '0')
  return real.format((centavos < 0 ? '-' : '') + digitos.slice(0, -2) + '.' + digitos.slice(-2))
}

export function resumir(lancamentos) {
  let entradas = 0
  let saidas = 0
  for (const { tipo, valor } of lancamentos) {
    if (!Number.isSafeInteger(valor) || valor < 0) throw new RangeError('Valor de lançamento inválido.')
    if (tipo === 'entrada') entradas += valor
    else if (tipo === 'saida') saidas += valor
    else throw new TypeError('Tipo de lançamento inválido.')
  }
  if (!Number.isSafeInteger(entradas) || !Number.isSafeInteger(saidas)) {
    throw new RangeError('Total acima do limite de precisão.')
  }
  return { entradas, saidas, saldo: entradas - saidas }
}
