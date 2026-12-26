import { saldoBanco } from './bancos.js'
import { resumir } from './financas.js'

function somar(total, valor) {
  const resultado = total + valor
  if (!Number.isSafeInteger(resultado)) throw new RangeError('Total fora do intervalo de centavos.')
  return resultado
}

function dividir(item) {
  const parcelas = item.tipo === 'conta' ? 1 : item.parcelas
  const pagas = item.pagas ?? 0
  if (!Number.isSafeInteger(item.valor) || !Number.isSafeInteger(parcelas) ||
      parcelas < 1 || parcelas > item.valor || !Number.isInteger(pagas) || pagas < 0 || pagas > parcelas) {
    throw new RangeError('Confira o valor e a quantidade de parcelas e pagamentos.')
  }
  // Distribui o resto pelas primeiras parcelas, um centavo por vez.
  const extras = item.valor % parcelas
  const base = (item.valor - extras) / parcelas
  return { parcelas, pagas, base, extras }
}

export function restante(item) {
  const { pagas, base, extras } = dividir(item)
  return item.valor - base * pagas - Math.min(pagas, extras)
}

// Datas civis, sem conversão para o fuso do dispositivo. Cada mês usa o dia
// original como referência, para que fevereiro não desloque os meses seguintes.
function vencimentos(data) {
  const [ano, mes, dia] = data.split('-').map(Number)
  const fimDeMes = dia === new Date(Date.UTC(ano, mes, 0)).getUTCDate()
  return indice => {
    const ultimo = new Date(Date.UTC(ano, mes + indice, 0))
    if (!fimDeMes) ultimo.setUTCDate(Math.min(dia, ultimo.getUTCDate()))
    return ultimo.toISOString().slice(0, 10)
  }
}

function gerarParcelas(item, apenasAbertas) {
  const { parcelas, pagas, base, extras } = dividir(item)
  const vencimento = vencimentos(item.data)
  const inicio = apenasAbertas ? pagas : 0
  return Array.from({ length: parcelas - inicio }, (_, posicao) => {
    const indice = inicio + posicao
    return {
      id: item.id,
      nome: item.nome,
      data: vencimento(indice),
      numero: indice + 1,
      parcelas,
      valor: base + (indice < extras ? 1 : 0),
    }
  })
}

export function parcelasDe(item) {
  return gerarParcelas(item, false)
}

export function calcular(itens, mes, hoje) {
  const noMes = item => item.data.slice(0, 7) === mes
  const caixa = itens.filter(item => (item.tipo === 'entrada' || item.tipo === 'saida') && noMes(item))
  const porCategoria = new Map()
  for (const { tipo, categoria, valor } of caixa) {
    if (tipo === 'saida') porCategoria.set(categoria, somar(porCategoria.get(categoria) ?? 0, valor))
  }
  const gastos = Array.from(porCategoria, ([categoria, valor]) => ({ categoria, valor }))
    .sort((a, b) => b.valor - a.valor)

  let ativos = 0
  let passivos = 0
  let dividas = 0
  let pendente = 0
  let vencidos = 0
  const agenda = []
  for (const item of itens) {
    if(item.tipo==='banco'){
      const saldo = saldoBanco(item,itens)
      if(saldo<0) passivos=somar(passivos,-saldo)
      else ativos=somar(ativos,saldo)
    }
    if (item.tipo === 'ativo' || item.tipo==='investimento') ativos = somar(ativos, item.valor)
    if (item.tipo === 'passivo') passivos = somar(passivos, item.valor)
    if (item.tipo !== 'conta' && item.tipo !== 'divida') continue
    // Os pagamentos já entram no caixa como saídas separadas.
    for (const parcela of gerarParcelas(item, true)) {
      const atrasada = parcela.data < hoje
      agenda.push({ ...parcela, atrasada })
      passivos = somar(passivos, parcela.valor)
      if (item.tipo === 'divida') dividas = somar(dividas, parcela.valor)
      if (noMes(parcela)) pendente = somar(pendente, parcela.valor)
      if (atrasada) vencidos = somar(vencidos, parcela.valor)
    }
  }
  agenda.sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0)
  return {
    ...resumir(caixa),
    ativos, passivos, liquido: ativos - passivos, dividas,
    pendente, vencidos, agenda, gastos,
  }
}
