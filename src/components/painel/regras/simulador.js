// Comparador educativo: contas fixas, sem recomendação. Regras conferidas em 24/12/2026:
// - IR regressivo do CDB e do Tesouro: Lei 11.033/2004, art. 1º.
// - LCI e LCA: 5% para títulos emitidos a partir de 01/01/2027 (Lei 15.588/2026, arts. 36 e 38).
// - Poupança isenta para pessoa física: Lei 8.981/1995, art. 68, III.
// - Custódia do Tesouro Selic: 0,20% ao ano sobre o que passa de R$ 10 mil (tabela da B3).
// - FGC: até R$ 250 mil por CPF e por instituição (fgc.org.br).
import { iso } from './dados.js'

export const limiteFgc = 25000000
const isentoCustodia = 1000000

export const impostoRegressivo = dias => dias<=180 ? .225 : dias<=360 ? .2 : dias<=720 ? .175 : .15
export const impostoLetras = emissao => emissao<'2027-01-01' ? 0 : .05

export function diasDoPrazo(hoje, meses) {
  const inicio = new Date(hoje+'T12:00')
  const fim = new Date(hoje+'T12:00')
  fim.setDate(1)
  fim.setMonth(fim.getMonth()+meses)
  const ultimo = new Date(fim.getFullYear(),fim.getMonth()+1,0).getDate()
  fim.setDate(Math.min(inicio.getDate(),ultimo))
  return Math.round((Date.parse(iso(fim))-Date.parse(iso(inicio)))/86400000)
}

// "95,5" vira 95.5. Aceita de 1 a 200% do CDI.
export function lerPercentual(texto) {
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(texto.trim())) return null
  const n = Number(texto.trim().replace(',','.'))
  return n>=1 && n<=200 ? n : null
}

// valor em centavos; taxas em %: cdi e selic ao ano, poupanca ao mês, ipca em 12 meses.
export function simular({ valor, meses, hoje, cdb, letra, taxas }) {
  if (!Number.isSafeInteger(valor) || valor<=0) throw new RangeError('Valor inválido em centavos.')
  const dias = diasDoPrazo(hoje,meses)
  const uteis = meses*21
  const renderCdi = percentual => {
    const dia = Math.pow(1+taxas.cdi/100,1/252)-1
    return Math.round(valor*Math.pow(1+dia*percentual/100,uteis))
  }
  const fechar = (id, bruto, aliquota, custo=0) => {
    const imposto = Math.round((bruto-valor)*aliquota)
    const liquido = bruto-imposto-custo
    return { id, bruto, aliquota, imposto, custo, liquido, ganho:liquido-valor, acimaFgc:id!=='tesouro' && bruto>limiteFgc }
  }
  const tesouro = Math.round(valor*Math.pow(1+taxas.selic/100,uteis/252))
  const custodia = Math.round(Math.max(0,(valor+tesouro)/2-isentoCustodia)*.002*meses/12)
  const opcoes = [
    fechar('poupanca',Math.round(valor*Math.pow(1+taxas.poupanca/100,meses)),0),
    fechar('tesouro',tesouro,impostoRegressivo(dias),custodia),
    fechar('cdb',renderCdi(cdb),impostoRegressivo(dias)),
    fechar('letra',renderCdi(letra),impostoLetras(hoje)),
  ].sort((a,b) => b.liquido-a.liquido)
  return { dias, opcoes, inflacao:Math.round(valor*Math.pow(1+taxas.ipca/100,meses/12)) }
}
