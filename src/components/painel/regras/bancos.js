// Com `ate`, o que está anotado para depois desse dia ainda não muda o saldo.
export function saldoBanco(banco, todos, ate) {
  let saldo = banco.valor
  for (const i of todos) {
    if (ate && i.data > ate) continue
    if (i.bancoId === banco.id) {
      if (i.tipo === 'entrada') saldo += i.valor
      if (i.tipo === 'saida' || i.tipo === 'transferencia') saldo -= i.valor
    }
    if (i.tipo === 'transferencia' && i.destinoId === banco.id) saldo += i.valor
    if (!Number.isSafeInteger(saldo)) throw new RangeError('Saldo fora do intervalo de centavos.')
  }
  return saldo
}
