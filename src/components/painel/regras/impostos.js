/* Regras de impostos para 2027. Valores em centavos, porcentagens em número (4 = 4%).
   Fontes lidas em 26/12/2026:
   - Simples, Anexos I a V de 2027 e 2028: LC 214/2025, Anexos XVIII a XXII (com a LC 227/2026), planalto.gov.br
   - MEI, parcelas fixas: LC 214/2025, Anexo XXIII; 5% do mínimo: LC 123/2006, art. 18-A; mínimo: Decreto 13.219/2026
   - MEI, limite de R$ 110 mil em 2027 e até 2 empregados: LC 238/2026 (o limite depende do Orçamento, art. 3º)
   - CBS de 10,4%: Resolução do Senado 61/2026 e LC 214/2025, art. 347. IBS de 0,1%: LC 214/2025, art. 344
   - Cobrança da CBS e do IBS a partir de 01/03/2027: acordo homologado no STF em 21/12/2026 (ADI 8.053), ainda sem julgamento final
   - Lucro Presumido, acréscimo acima de R$ 5 milhões: LC 224/2025 e LC 239/2026 (20% no IRPJ em janeiro e na CSLL em março) */

export const CONFERIDO = '26/12/2026'
export const INICIO_CBS = '2027-03'
export const minimoDe = mes => mes >= '2027-01' ? 174300 : 162100

export const regimes = { mei: 'MEI', simples: 'Simples Nacional', presumido: 'Lucro Presumido' }

// Atividade em linguagem comum, com o anexo do Simples e a presunção do Lucro Presumido (IRPJ e CSLL).
export const atividades = {
  comercio: { nome: 'Comércio', detalhe: 'Loja, mercado, revenda', anexo: 'I', presuncao: [8, 12], consumo: 'ICMS' },
  industria: { nome: 'Indústria', detalhe: 'Fabricação e produção própria', anexo: 'II', presuncao: [8, 12], consumo: 'ICMS' },
  servicos: { nome: 'Serviços em geral', detalhe: 'Salão, oficina, escola, manutenção', anexo: 'III', presuncao: [32, 32], consumo: 'ISS' },
  intelectual: { nome: 'Serviços intelectuais', detalhe: 'Consultoria, design, programação, engenharia', anexo: 'V', presuncao: [32, 32], consumo: 'ISS' },
  obras: { nome: 'Obras, limpeza e advocacia', detalhe: 'Construção, vigilância, conservação', anexo: 'IV', presuncao: [32, 32], consumo: 'ISS' },
}
export const atividadesMei = { comercio: 'Comércio ou indústria', servicos: 'Serviços', ambos: 'Comércio e serviços' }

const TETOS = [18000000, 36000000, 72000000, 180000000, 360000000, 480000000]
export const LIMITE_SIMPLES = 480000000
export const SUBLIMITE = 360000000
const nomes = {
  I: ['IRPJ', 'CSLL', 'CBS', 'INSS da empresa', 'ICMS', 'IBS'],
  II: ['IRPJ', 'CSLL', 'CBS', 'INSS da empresa', 'IPI', 'ICMS', 'IBS'],
  III: ['IRPJ', 'CSLL', 'CBS', 'INSS da empresa', 'ISS', 'IBS'],
  IV: ['IRPJ', 'CSLL', 'CBS', 'ISS', 'IBS'],
  V: ['IRPJ', 'CSLL', 'CBS', 'INSS da empresa', 'ISS', 'IBS'],
}
// Cada faixa: [alíquota, parcela a deduzir em reais, partilha]. A partilha segue a ordem de `nomes`.
const i1 = [5.5, 3.5, 15.33, 41.5, 34, .17], i3 = [5.5, 3.5, 15.33, 42, 33.5, .17], ii = [5.5, 3.5, 13.85, 37.5, 7.5, 32, .15]
export const anexos = {
  I: [[4, 0, i1], [7.3, 5940, i1], [9.5, 13860, i3], [10.7, 22500, i3], [14.3, 87300, i3], [18.9, 378000, [13.58, 10.06, 34.02, 42.34, 0, 0]]],
  II: [[4.5, 0, ii], [7.8, 5940, ii], [10, 13860, ii], [11.2, 22500, ii], [14.7, 85500, ii], [29.9, 720000, [8.53, 7.53, 25.22, 23.59, 35.13, 0, 0]]],
  III: [[6, 0, [4, 3.5, 15.43, 43.4, 33.5, .17]], [11.2, 9360, [4, 3.5, 16.91, 43.4, 32, .19]], [13.5, 17640, [4, 3.5, 16.41, 43.4, 32.5, .19]],
    [16, 35640, [4, 3.5, 16.41, 43.4, 32.5, .19]], [21, 125640, [4, 3.5, 15.43, 43.4, 33.5, .17]], [32.9, 648000, [35.09, 15.04, 19.29, 30.58, 0, 0]]],
  IV: [[4.5, 0, [18.8, 15.2, 21.26, 44.5, .24]], [9, 8100, [19.8, 15.2, 24.73, 40, .27]], [10.2, 12420, [20.8, 15.2, 23.74, 40, .26]],
    [14, 39780, [17.8, 19.2, 22.75, 40, .25]], [22, 183780, [18.8, 19.2, 21.76, 40, .24]], [32.9, 828000, [53.71, 21.59, 24.7, 0, 0]]],
  V: [[15.5, 0, [25, 15, 16.96, 28.85, 14, .19]], [18, 4500, [23, 15, 16.96, 27.85, 17, .19]], [19.5, 9900, [24, 15, 17.95, 23.85, 19, .2]],
    [20.5, 17100, [21, 15, 18.94, 23.85, 21, .21]], [23, 62100, [23, 12.5, 16.96, 23.85, 23.5, .19]], [30.4, 540000, [35.1, 15.54, 19.78, 29.58, 0, 0]]],
}

// Divide o total em centavos inteiros: a sobra do arredondamento vai para as maiores partes.
function repartir(total, pesos) {
  const soma = pesos.reduce((s, p) => s + p, 0)
  if (!soma) return pesos.map(() => 0)
  const exatos = pesos.map(p => total * p / soma)
  const partes = exatos.map(Math.floor)
  const ordem = exatos.map((v, i) => [v - partes[i], i]).sort((a, b) => b[0] - a[0])
  const falta = total - partes.reduce((s, p) => s + p, 0)
  for (let i = 0; i < falta; i++) partes[ordem[i][1]]++
  return partes
}

export function meiLimite(ano) {
  return ano >= 2028 ? 14000000 : ano === 2027 ? 11000000 : 8100000
}

export function calcularMei({ atividade = 'comercio', mes }) {
  const novo = mes >= '2027-01'
  const partes = [['INSS', Math.round(minimoDe(mes) * .05)]]
  if (atividade !== 'servicos') partes.push(['ICMS', 100])
  if (atividade !== 'comercio') partes.push(['ISS', 500])
  if (novo) partes.push(['CBS e IBS', 100])
  return { total: partes.reduce((s, p) => s + p[1], 0), partes }
}

// receita: vendas do mês; receita12: vendas dos 12 meses anteriores; folha12: salários, pró-labore e encargos do mesmo período.
export function calcularSimples({ atividade, receita, receita12, folha12 = 0, mes = '2027-03' }) {
  const fatorR = receita12 > 0 ? folha12 / receita12 : null
  let anexo = atividades[atividade].anexo
  if (anexo === 'V' && fatorR >= .28) anexo = 'III'
  const fora = receita12 > LIMITE_SIMPLES
  const achada = TETOS.findIndex(t => receita12 <= t)
  const faixa = achada < 0 ? 5 : achada
  const [aliquota, deduzir, partilha] = anexos[anexo][faixa]
  const efetiva = receita12 > 0 ? (receita12 * aliquota / 100 - deduzir * 100) / receita12 * 100 : aliquota
  const total = Math.round(receita * efetiva / 100)
  // O ISS dentro do Simples para em 5% do faturamento; o que passa vai para os outros tributos.
  const iss = nomes[anexo].indexOf('ISS')
  const pesos = [...partilha]
  if (iss >= 0 && efetiva * partilha[iss] / 100 > 5) {
    const resto = 100 - partilha[iss]
    const novo = 5 / efetiva * 100
    pesos.forEach((p, i) => { pesos[i] = i === iss ? novo : p / resto * (100 - novo) })
  }
  const valores = repartir(total, pesos)
  let partes = nomes[anexo].map((n, i) => [n, valores[i]])
  // Em 2026 a mesma fatia ainda tem o nome antigo.
  if (mes < '2027-01') {
    const antigos = partes.filter(p => p[0] === 'CBS' || p[0] === 'IBS').reduce((s, p) => s + p[1], 0)
    partes = partes.filter(p => p[0] !== 'IBS').map(p => p[0] === 'CBS' ? ['PIS e Cofins', antigos] : p)
  }
  return { anexo, faixa: faixa + 1, aliquota, efetiva, fatorR, fora, total, foraDoDas: receita12 > SUBLIMITE, partes: partes.filter(p => p[1] > 0) }
}

export const reducoes = { 0: 'Sem redução', 30: '30% (profissões com conselho)', 60: '60% (saúde, educação, alimentos)' }

// Estimativa mensal do Lucro Presumido. O IRPJ e a CSLL são apurados por trimestre; aqui vai um terço de cada vez.
export function calcularPresumido({ atividade, receita, compras = 0, local = 0, reducao = 0, mes }) {
  const { presuncao: [baseIr, baseCs], consumo } = atividades[atividade]
  const excedente = Math.max(0, receita - 500000000 / 12)
  const acrescimo = tributo => tributo === 'csll' && mes < INICIO_CBS ? .1 : mes < '2027-01' ? .1 : .2
  const lucroIr = (receita + excedente * acrescimo('irpj')) * baseIr / 100
  const lucroCs = (receita + excedente * acrescimo('csll')) * baseCs / 100
  const partes = [
    ['IRPJ', Math.round(lucroIr * .15 + Math.max(0, lucroIr - 2000000) * .1)],
    ['CSLL', Math.round(lucroCs * .09)],
  ]
  const municipal = Math.round(receita * local / 100)
  partes.push([consumo, municipal])
  if (mes < INICIO_CBS) partes.push(['PIS', Math.round(receita * .0065)], ['Cofins', Math.round(receita * .03)])
  else {
    // CBS e IBS incidem sobre o preço sem ICMS, ISS nem eles mesmos, e descontam o que veio nas compras.
    const base = Math.max(0, receita - municipal) * (1 - reducao / 100)
    partes.push(['CBS', Math.max(0, Math.round(base * .104 - compras * .104))], ['IBS', Math.max(0, Math.round(base * .001 - compras * .001))])
  }
  const total = partes.reduce((s, p) => s + p[1], 0)
  return { total, efetiva: receita ? total / receita * 100 : 0, partes: partes.filter(p => p[1] > 0) }
}

/* Folha. A tabela do INSS de 2027 ainda não foi encontrada publicada: vale a de 2026 (Portaria MPS/MF 13/2026). */
const FAIXAS_INSS = [[162100, .075], [290284, .09], [435427, .12], [847555, .14]]
export const TETO_INSS = 847555
export function inssEmpregado(salario) {
  let desconto = 0, piso = 0
  for (const [teto, taxa] of FAIXAS_INSS) {
    if (salario <= piso) break
    desconto += (Math.min(salario, teto) - piso) * taxa
    piso = teto
  }
  return Math.round(desconto)
}

export const vinculos = { clt: 'Carteira assinada', prolabore: 'Sócio (pró-labore)', prestador: 'Prestador ou diarista' }

// O INSS da empresa sobre a folha: 3% no MEI, zero nos anexos que já o incluem no DAS, e a regra geral no resto.
export function taxaPatronal({ regime, atividade }, vinculo) {
  if (vinculo === 'prestador') return 0
  if (regime === 'mei') return vinculo === 'clt' ? .03 : 0
  if (regime === 'simples' && atividades[atividade]?.anexo !== 'IV') return 0
  if (vinculo === 'prolabore') return .2
  return regime === 'simples' ? .22 : .278
}

export function custoDe({ salario, vinculo }, empresa) {
  if (vinculo === 'prestador') return { liquido: salario, inss: 0, patronal: 0, fgts: 0, reservas: 0, total: salario }
  const patronal = Math.round(salario * taxaPatronal(empresa, vinculo))
  if (vinculo === 'prolabore') {
    const inss = Math.round(Math.min(salario, TETO_INSS) * .11)
    return { liquido: salario - inss, inss, patronal, fgts: 0, reservas: 0, total: salario + patronal }
  }
  const inss = inssEmpregado(salario)
  const fgts = Math.round(salario * .08)
  // Um doze avos do 13º e das férias com um terço, já com os encargos em cima.
  const reservas = Math.round((salario / 12 + salario / 12 * 4 / 3) * (1.08 + taxaPatronal(empresa, vinculo)))
  return { liquido: salario - inss, inss, patronal, fgts, reservas, total: salario + patronal + fgts + reservas }
}
