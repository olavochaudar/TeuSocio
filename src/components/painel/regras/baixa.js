// Lê o valor digitado em uma baixa e diz se foi inteira, parcial, com desconto ou com juros.
import { valorEmCentavos } from './financas.js'

export const LIMITE = 99999999999
export function lerBaixa(texto, falta, resto) {
  const valor = valorEmCentavos(texto)
  if (!valor || valor > LIMITE) return { erro: 'Digite um valor positivo em reais, como 1.250,00.' }
  if (valor > falta) return { valor, juros: valor - falta }
  if (valor === falta) return { valor }
  if (resto === 'desconto') return { valor, desconto: falta - valor }
  return resto === 'aberto' ? { valor, parcial: true } : { erro: 'Diga o que acontece com o valor que falta.' }
}

const MES = /^\d{4}-(0[1-9]|1[0-2])$/
// Campos opcionais do lançamento. Só entram no registro quando preenchidos; o mês só quando difere da data.
export function lerDetalhes(f, data) {
  const centro = f.centro?.trim().slice(0, 40)
  return {
    ...(['fixo', 'variavel'].includes(f.natureza) && { natureza: f.natureza }),
    ...(centro && { centro }),
    ...(MES.test(f.competencia) && f.competencia !== data.slice(0, 7) && { competencia: f.competencia }),
  }
}
