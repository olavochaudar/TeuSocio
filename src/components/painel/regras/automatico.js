// Automação por regras fixas, sem IA: o mesmo cadastro sempre dá o mesmo resultado.
import { iso, porData } from './dados.js'
import { normalizar, sugerir, sugerirNaEmpresa } from './extrato.js'

const ANTECEDENCIA = 30 // dias de aviso para contas a pagar
const MAXIMO = 60 // lançamentos por regra em cada abertura do app

export const vazio = { fixos: [], palavras: [] }

function somarDias(data, n) {
  const d = new Date(data + 'T12:00')
  d.setDate(d.getDate() + n)
  return iso(d)
}

// O dia escolhido é a referência: dia 31 vira 28 em fevereiro e volta a 31 em março.
export function mesSeguinte(data, dia) {
  const [ano, mes] = data.split('-').map(Number)
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate()
  return new Date(Date.UTC(ano, mes, Math.min(dia, ultimo))).toISOString().slice(0, 10)
}

export function retomar(fixo, hoje) {
  let proxima = fixo.proxima
  while (proxima < hoje) proxima = mesSeguinte(proxima, fixo.dia)
  return { ...fixo, proxima, pausado: false }
}

// Cria o que já venceu. Contas a pagar entram antes, para aparecerem nos avisos.
export function executar(fixos, itens, hoje) {
  const ids = new Set(itens.map(i => i.id))
  const novos = []
  const atualizados = fixos.map(fixo => {
    if (fixo.pausado) return fixo
    const ate = fixo.tipo === 'conta' ? somarDias(hoje, ANTECEDENCIA) : hoje
    let { proxima } = fixo
    for (let n = 0; proxima <= ate && n < MAXIMO; n++) {
      const id = fixo.id + ':' + proxima
      if (!ids.has(id)) {
        novos.push({ id, automatico: fixo.id, tipo: fixo.tipo, nome: fixo.nome, valor: fixo.valor,
          categoria: fixo.categoria, area: fixo.area, data: proxima, parcelas: 1, pagas: 0 })
      }
      proxima = mesSeguinte(proxima, fixo.dia)
    }
    return proxima === fixo.proxima ? fixo : { ...fixo, proxima }
  })
  return { novos, fixos: atualizados, mudou: atualizados.some((f, i) => f !== fixos[i]) }
}

export function categorizar(nome, palavras = [], area) {
  const texto = normalizar(nome)
  const regra = palavras.filter(p => texto.includes(normalizar(p.termo)))
    .sort((a, b) => b.termo.length - a.termo.length)[0]
  return regra?.categoria || (area === 'negocio' ? sugerirNaEmpresa : sugerir)(nome)
}

// Só mexe no que está em Outros: a categoria escolhida pela pessoa nunca muda.
export function organizar(itens, palavras) {
  let total = 0
  const novos = itens.map(i => {
    if (!['entrada', 'saida'].includes(i.tipo) || i.categoria !== 'Outros') return i
    const categoria = categorizar(i.nome, palavras, i.area)
    if (categoria === 'Outros') return i
    total++
    return { ...i, categoria }
  })
  return { total, itens: novos }
}

// Mesmo nome, valor e área em dois meses seguidos, ainda sem regra.
export function sugestoes(itens, fixos, hoje) {
  const chave = i => [i.tipo, i.area, normalizar(i.nome), i.valor].join('|')
  const prontos = new Set(fixos.map(f => [f.tipo, f.area, normalizar(f.nome)].join('|')))
  const grupos = new Map()
  for (const i of itens) {
    if (!['entrada', 'saida'].includes(i.tipo) || i.origem || i.automatico || i.data > hoje) continue
    if (prontos.has([i.tipo, i.area, normalizar(i.nome)].join('|'))) continue
    const k = chave(i)
    if (!grupos.has(k)) grupos.set(k, [])
    grupos.get(k).push(i)
  }
  const recente = somarDias(hoje, -45)
  const lista = []
  for (const grupo of grupos.values()) {
    const ultimo = grupo.sort(porData).at(-1)
    if (ultimo.data < recente) continue
    const mes = ultimo.data.slice(0, 7)
    if (!grupo.some(i => mesSeguinte(i.data, 1).slice(0, 7) === mes)) continue
    const dia = Number(ultimo.data.slice(8))
    lista.push({ tipo: ultimo.tipo, nome: ultimo.nome, valor: ultimo.valor, categoria: ultimo.categoria,
      area: ultimo.area, dia, proxima: mesSeguinte(ultimo.data, dia) })
  }
  return lista
}
