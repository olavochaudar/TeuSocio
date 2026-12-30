// Foto do perfil: conferência do arquivo e conta do recorte. A imagem é redesenhada em JPEG pequeno,
// o que também tira dados escondidos no arquivo, como o local onde ela foi feita.
export const LADO = 320
export const ACEITOS = ['image/jpeg', 'image/png', 'image/webp']
const MAXIMO = 15 * 1024 * 1024

export function erroArquivo(arquivo) {
  if (!ACEITOS.includes(arquivo.type)) return 'Escolha uma foto em JPG, PNG ou WebP.'
  if (arquivo.size > MAXIMO) return 'Essa foto tem mais de 15 MB. Escolha uma menor.'
  return ''
}

// Só mostra o que este app mesmo gerou.
export const fotoValida = foto => typeof foto === 'string' && foto.length < 200_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(foto) ? foto : ''

// Pedaço quadrado da imagem que aparece no círculo. x e y vão de 0 a 1; meio é 0,5.
export function recorte(largura, altura, { x, y, zoom }) {
  const lado = Math.min(largura, altura) / zoom
  return { lado, x: (largura - lado) * x, y: (altura - lado) * y }
}

const limitar = n => Math.min(1, Math.max(0, n))
// Arrastar a foto: dx e dy são frações do círculo.
export function mover(largura, altura, ajuste, dx, dy) {
  const { lado } = recorte(largura, altura, ajuste)
  const passo = (sobra, d) => sobra > 0 ? d * lado / sobra : 0
  return { ...ajuste, x: limitar(ajuste.x - passo(largura - lado, dx)), y: limitar(ajuste.y - passo(altura - lado, dy)) }
}
