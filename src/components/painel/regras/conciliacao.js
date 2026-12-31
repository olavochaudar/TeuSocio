// Liga o extrato importado ao que já estava anotado, para o mesmo dinheiro não entrar duas vezes.
import { aReceber, doNegocio } from './empresa.js'
import { diasDesde } from './contas.js'
import { calcular } from './motor.js'

const perto = (a, b, limite) => Math.abs(diasDesde(a, b)) <= limite

// Para cada linha: `par` = conta ou venda em aberto com o mesmo valor; `parecido` = movimento anotado à mão que pode ser o mesmo.
export function casar(lote, empresa, todos, hoje) {
  const itens = doNegocio(todos)
  const porId = new Map(itens.map(i => [i.id, i]))
  const contas = calcular(itens, hoje.slice(0, 7), hoje).agenda.filter(p => !porId.get(p.id).cartaoId && p.numero === (porId.get(p.id).pagas ?? 0) + 1).map(p => ({ ...p, sentido: 'saida' }))
  const vendas = aReceber(empresa, itens, hoje).filter(r => !r.recebida).map(r => ({ ...r, sentido: 'entrada' }))
  const abertos = [...contas, ...vendas]
  const manuais = itens.filter(i => ['entrada', 'saida'].includes(i.tipo) && !i.importado)
  const usados = new Set()
  const escolher = (lista, l, dias) => {
    const achado = lista.filter(c => !usados.has(c.id) && c.valor === l.valor && perto(c.data, l.data, dias)).sort((a, b) => Math.abs(diasDesde(a.data, l.data)) - Math.abs(diasDesde(b.data, l.data)))[0]
    if (achado) usados.add(achado.id)
    return achado
  }
  return lote.map(l => {
    if (l.repetido) return l
    const parecido = escolher(manuais.filter(i => i.tipo === l.tipo && (!i.bancoId || i.bancoId === l.bancoId)), l, 2)
    if (parecido) return { ...l, incluir: false, parecido: { id: parecido.id, nome: parecido.nome, data: parecido.data } }
    const par = escolher(abertos.filter(a => a.sentido === l.tipo), l, 5)
    return par ? { ...l, par: { id: par.id, nome: par.nome, data: par.data, numero: par.numero, contatoId: par.contatoId ?? porId.get(par.id)?.contatoId }, baixar: true } : l
  })
}

// Grava o lote. Quem tem par vira a baixa da conta ou da venda, em vez de um lançamento solto.
export function importar(lote, todos) {
  const baixas = new Map()
  const novos = lote.filter(l => l.incluir).map(l => {
    const item = { id: l.id, tipo: l.tipo, valor: l.valor, nome: l.nome, categoria: l.categoria, data: l.data, area: l.area, bancoId: l.bancoId, pagas: 0, parcelas: 1, importado: true }
    if (!l.par || !l.baixar) return item
    if (l.tipo === 'saida') { baixas.set(l.par.id, l.par.numero); item.parcela = l.par.numero }
    return { ...item, origem: l.par.id, contatoId: l.par.contatoId || null }
  })
  return [...novos, ...todos.map(i => baixas.has(i.id) && baixas.get(i.id) === (i.pagas ?? 0) + 1 ? { ...i, pagas: i.pagas + 1 } : i)]
}
