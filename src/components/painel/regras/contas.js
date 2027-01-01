import { saldoBanco } from './bancos.js'

const sinal = i => i.tipo === 'entrada' ? i.valor : -i.valor
const trocar = (todos, novo) => todos.map(i => i.id === novo.id ? novo : i)

// Lançamentos do mês que ainda não dizem de qual conta saíram ou entraram.
export function semConta(todos, mes, area) {
  return todos.filter(i => (i.tipo === 'entrada' || i.tipo === 'saida') && !i.bancoId && i.area === area && i.data.startsWith(mes))
}

// Liga os lançamentos à conta. O saldo que a pessoa informou costuma já incluir
// esses valores; nesse caso o valor inicial compensa e o saldo de hoje não muda.
export function vincular(ids, banco, todos, manterSaldo, hoje) {
  const escolhidos = new Set(ids)
  const soma = todos.reduce((s, i) => escolhidos.has(i.id) && !(hoje && i.data > hoje) ? s + sinal(i) : s, 0)
  const ligados = todos.map(i => escolhidos.has(i.id) ? { ...i, bancoId: banco.id } : i)
  return manterSaldo ? trocar(ligados, { ...banco, valor: banco.valor - soma }) : ligados
}

// Acerta a conta com o saldo visto no aplicativo do banco.
// Com `registrar`, a diferença vira um lançamento; sem ele, só o saldo muda.
export function conferir(banco, todos, informado, hoje, registrar) {
  const diferenca = informado - saldoBanco(banco, todos, hoje)
  const conferida = { ...banco, conferido: hoje }
  if (!diferenca) return trocar(todos, conferida)
  if (!registrar) return trocar(todos, { ...conferida, valor: banco.valor + diferenca })
  return [{ id: crypto.randomUUID(), tipo: diferenca > 0 ? 'entrada' : 'saida', nome: 'Ajuste de saldo', valor: Math.abs(diferenca),
    categoria: 'Outros', area: banco.area, data: hoje, bancoId: banco.id, parcelas: 1, pagas: 0 }, ...trocar(todos, conferida)]
}

// Quanto do saldo sobra depois do que vence até o fim do mês atual, com os atrasados.
export function sobra(saldo, agenda, hoje) {
  const mes = hoje.slice(0, 7)
  const ate = agenda.filter(p => p.data.slice(0, 7) <= mes)
  const contas = ate.reduce((s, p) => s + p.valor, 0)
  return { contas, quantidade: ate.length, livre: saldo - contas }
}

export function diasDesde(data, hoje) {
  return Math.round((new Date(hoje + 'T12:00') - new Date(data + 'T12:00')) / 86400000)
}
