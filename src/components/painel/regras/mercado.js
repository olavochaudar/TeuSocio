// Cotações e taxas públicas do Banco Central (sistema SGS), sem chave e sem servidor.
// Só o número da série e as datas saem do navegador: nenhum dado do cliente é enviado.
import { iso } from './dados.js'

export const series = {
  dolar: { id:1, dias:45 },       // dólar PTAX, venda (R$)
  euro: { id:21619, dias:45 },    // euro PTAX, venda (R$)
  meta: { id:432, dias:10 },      // meta da Selic (% ao ano)
  selic: { id:1178, dias:15 },    // Selic efetiva (% ao ano)
  cdi: { id:4389, dias:15 },      // CDI (% ao ano)
  poupanca: { id:195, dias:15 },  // rendimento da poupança (% ao mês)
  ipca: { id:13522, dias:120 },   // IPCA acumulado em 12 meses (%)
}
export const taxas = ['meta','selic','cdi','poupanca','ipca']
const guarda = 'teusocio:mercado:v1'
const validade = 30 * 60 * 1000

const barras = data => data.split('-').reverse().join('/')

export function endereco({ id, dias }, hoje) {
  const inicio = new Date(hoje+'T12:00')
  inicio.setDate(inicio.getDate()-dias)
  return 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.'+id+'/dados?formato=json&dataInicial='+barras(iso(inicio))+'&dataFinal='+barras(hoje)
}

// Recebe a resposta do Banco Central e devolve [{data:'2026-12-24', valor:5.6779}], da mais antiga para a mais nova.
export function lerSerie(resposta, hoje) {
  if (!Array.isArray(resposta)) throw new TypeError('Resposta inesperada do Banco Central.')
  const pontos = resposta.map(p => ({ data:String(p?.data).split('/').reverse().join('-'), valor:p?.valor==null || p.valor==='' ? NaN : Number(p.valor) }))
    .filter(p => /^\d{4}-\d{2}-\d{2}$/.test(p.data) && Number.isFinite(p.valor) && p.data<=hoje)
    .sort((a,b) => a.data<b.data ? -1 : 1)
  if (!pontos.length) throw new RangeError('Série sem valores no período.')
  return pontos
}

export function lerGuardado() {
  try {
    const salvo = JSON.parse(localStorage.getItem(guarda))
    if (!salvo || typeof salvo.series!=='object' || !salvo.series) return null
    const validas = Object.entries(salvo.series).filter(([k,s]) => series[k] && Array.isArray(s) && s.length &&
      s.every(p => typeof p?.data==='string' && Number.isFinite(p.valor)))
    return { em:Number(salvo.em) || 0, series:Object.fromEntries(validas) }
  } catch { return null }
}

export const recente = (salvo, hoje) => !!salvo && Date.now()-salvo.em<validade && iso(new Date(salvo.em))===hoje &&
  Object.keys(series).every(k => salvo.series[k])

// Busca tudo ao mesmo tempo. O que falhar continua com o último valor guardado, e volta em "falhas".
export async function atualizar(hoje, salvo) {
  const nomes = Object.keys(series)
  const respostas = await Promise.allSettled(nomes.map(async k => {
    const r = await fetch(endereco(series[k],hoje), { signal:AbortSignal.timeout(15000), referrerPolicy:'no-referrer' })
    if (!r.ok) throw new Error('HTTP '+r.status)
    return lerSerie(await r.json(),hoje)
  }))
  const novo = { em:Date.now(), series:{ ...salvo?.series } }
  const falhas = []
  respostas.forEach((r,i) => r.status==='fulfilled' ? novo.series[nomes[i]] = r.value : falhas.push(nomes[i]))
  if (falhas.length) novo.em = salvo?.em ?? 0
  try { localStorage.setItem(guarda,JSON.stringify(novo)) } catch { /* sem espaço: segue só na memória */ }
  return { dados:novo, falhas }
}
