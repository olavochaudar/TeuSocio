// Nome simples do aparelho a partir do que o navegador informa. Serve só para a pessoa reconhecer.
const navegadores = [['Edge', /Edg(e|A|iOS)?\//], ['Opera', /OPR\//], ['Samsung Internet', /SamsungBrowser/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]]
const sistemas = [['iPhone', /iPhone/], ['iPad', /iPad/], ['Android', /Android/], ['Windows', /Windows/], ['Mac', /Mac OS X|Macintosh/], ['Linux', /Linux|CrOS/]]
const achar = (lista, texto) => lista.find(([, regra]) => regra.test(texto))?.[0]

export function nomeAparelho(texto = '') {
  const partes = [achar(navegadores, texto || ''), achar(sistemas, texto || '')].filter(Boolean)
  return partes.join(' no ') || 'Aparelho não identificado'
}
