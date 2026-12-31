// Regras da tela de código e a pausa que deixa a confirmação aparecer antes de a tela seguir.
export const TAMANHO = 6
export const soNumeros = texto => String(texto).replace(/\D/g, '').slice(0, TAMANHO)
export const relogio = segundos => Math.floor(segundos / 60) + ':' + String(segundos % 60).padStart(2, '0')

// ana.souza@gmail.com vira an•••@gmail.com: dá para conferir sem deixar o e-mail inteiro na tela.
export function mascararEmail(email) {
  const [nome, dominio] = String(email).split(/@(?=[^@]*$)/)
  return dominio ? nome.slice(0, nome.length > 3 ? 2 : 1) + '•••@' + dominio : ''
}

// O acesso avisa a entrada na mesma hora. Enquanto está segurado, a troca de tela espera na fila, em ordem.
let fila = null
export const segurar = () => { fila ??= [] }
export const passar = acao => { if (fila) fila.push(acao); else acao() }
export function soltar() {
  const esperando = fila
  fila = null
  esperando?.forEach(acao => acao())
}
