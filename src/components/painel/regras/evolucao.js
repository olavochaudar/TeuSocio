import { saldoBanco } from './bancos.js'

// Saldo da conta ao fim de cada dia do mês, até hoje ou até o último registro.
export function evolucaoDoSaldo(banco, todos, mes, hoje) {
  const daConta = todos.filter(i => i.bancoId === banco.id || i.destinoId === banco.id)
  const ultimoDia = mes + '-' + String(new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate()).padStart(2, '0')
  const ultimoRegistro = daConta.reduce((d, i) => i.data.startsWith(mes) && i.data > d ? i.data : d, mes + '-01')
  const fim = hoje >= ultimoDia ? ultimoDia : [hoje, ultimoRegistro].sort()[1]
  const inicio = saldoBanco(banco, daConta.filter(i => i.data < mes + '-01'))
  const pontos = []
  for (let dia = 1; dia <= +fim.slice(8); dia++) {
    const data = mes + '-' + String(dia).padStart(2, '0')
    pontos.push(saldoBanco({ ...banco, valor: pontos.at(-1) ?? inicio }, daConta.filter(i => i.data === data)))
  }
  return { inicio, pontos }
}
