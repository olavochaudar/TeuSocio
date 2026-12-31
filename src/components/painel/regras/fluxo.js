// Fluxo de caixa da empresa: saldo de hoje, dia a dia e projeção. Só lê registros; nada aqui grava ou movimenta dinheiro.
import { mesSeguinte } from './automatico.js'
import { deslocar, iso, porData } from './dados.js'
import { aReceber, chaveFolha, doNegocio, pagoNaFolha } from './empresa.js'
import { custoDe } from './impostos.js'
import { calcular, parcelasDe } from './motor.js'

export const situacoes = { realizado: 'Realizado', previsto: 'Previsto', atrasado: 'Atrasado', quitado: 'Quitado', desconhecido: 'A confirmar' }
const soma = (lista, ler = i => i.valor) => lista.reduce((s, i) => s + ler(i), 0)
const ehCaixa = i => i.tipo === 'entrada' || i.tipo === 'saida'
export function somarDias(data, n) {
  const d = new Date(data + 'T12:00')
  d.setDate(d.getDate() + n)
  return iso(d)
}
const fimDoMes = mes => somarDias(deslocar(mes, 1) + '-01', -1)

// Diz quanto cada registro mexe no saldo conhecido. `null` = movimento sem conta, quando não há dinheiro em caixa informado.
function leitor(empresa, itens) {
  const contas = new Set(itens.filter(i => i.tipo === 'banco').map(i => i.id))
  const { gaveta } = empresa
  return i => {
    // Transferência entre contas da empresa sai de uma e entra na outra: o total não muda.
    if (i.tipo === 'transferencia') return (contas.has(i.destinoId) ? i.valor : 0) - (contas.has(i.bancoId) ? i.valor : 0)
    if (!ehCaixa(i)) return 0
    const valor = i.tipo === 'entrada' ? i.valor : -i.valor
    if (contas.has(i.bancoId)) return valor
    if (!gaveta) return null
    return i.data >= gaveta.data ? valor : 0
  }
}

// Saldo no fim do dia: contas bancárias mais o dinheiro em caixa. Sem nenhum dos dois, o saldo é desconhecido (null).
export function saldoEm(empresa, todos, data) {
  const itens = doNegocio(todos)
  const bancos = itens.filter(i => i.tipo === 'banco')
  if (!bancos.length && !empresa.gaveta) return null
  const ler = leitor(empresa, itens)
  const total = soma(bancos) + (empresa.gaveta?.valor ?? 0) + soma(itens.filter(i => i.data <= data), i => ler(i) ?? 0)
  if (!Number.isSafeInteger(total)) throw new RangeError('Saldo fora do intervalo de centavos.')
  return total
}

// Movimentos do mês que não mexem no saldo, porque ninguém disse de qual conta saíram ou entraram.
export function semSaldo(empresa, todos, mes, hoje) {
  const itens = doNegocio(todos)
  const ler = leitor(empresa, itens)
  return itens.filter(i => ehCaixa(i) && i.data.startsWith(mes) && i.data <= hoje && ler(i) === null)
}

// Salários do mês que ainda não têm pagamento anotado. Se a pessoa lança a folha de outro jeito, não repete.
function folhaDoMes(empresa, itens, mes) {
  const lancaPorFora = itens.some(i => i.categoria === 'Salário' && i.data.startsWith(mes) && ['saida', 'conta', 'divida'].includes(i.tipo) && !String(i.origem || '').endsWith(':' + mes))
  if (lancaPorFora) return []
  const ultimo = Number(fimDoMes(mes).slice(8))
  return empresa.equipe.filter(p => p.inicio.slice(0, 7) <= mes && !pagoNaFolha(p, mes, itens)).map(p => ({
    id: chaveFolha(p, mes), nome: (p.vinculo === 'clt' ? 'Salário de ' : 'Pagamento de ') + p.nome, valor: custoDe(p, empresa).liquido, categoria: 'Salário',
    data: mes + '-' + String(Math.min(p.dia, ultimo)).padStart(2, '0'), sentido: 'saida', fonte: 'equipe', pessoa: p }))
}

// Tudo o que deve entrar e sair até a data. Cada valor aparece uma vez: o que já virou movimento não volta como previsão.
export function eventos(empresa, todos, hoje, ate, fixos = []) {
  const itens = doNegocio(todos)
  const porId = new Map(itens.map(i => [i.id, i]))
  const lista = [], fora = [], aConfirmar = []
  for (const p of calcular(itens, hoje.slice(0, 7), hoje).agenda) {
    if (p.data > ate) continue
    const item = porId.get(p.id)
    // Conta atrasada ainda precisa ser paga: a projeção considera que ela sai hoje.
    lista.push({ ...p, vencimento: p.data, data: p.atrasada ? hoje : p.data, sentido: 'saida', fonte: item.cartaoId ? 'cartao' : item.tipo, categoria: item.categoria, contatoId: item.contatoId, item })
  }
  for (const r of aReceber(empresa, itens, hoje)) {
    if (r.recebida || r.data > ate) continue
    const evento = { ...r, vencimento: r.data, sentido: 'entrada', fonte: 'venda', categoria: r.categoria || 'Vendas' }
    if (r.atrasada) fora.push(evento)
    else lista.push(evento)
  }
  for (const i of itens) {
    if (ehCaixa(i) && i.data > hoje && i.data <= ate) lista.push({ id: i.id, nome: i.nome, valor: i.valor, data: i.data, vencimento: i.data, sentido: i.tipo, fonte: 'agendado', categoria: i.categoria, contatoId: i.contatoId, item: i })
  }
  for (const f of fixos) {
    if (f.pausado || f.area !== 'negocio') continue
    for (let data = f.proxima, n = 0; data <= ate && n < 60; data = mesSeguinte(data, f.dia), n++) {
      const id = f.id + ':' + data
      if (!porId.has(id) && data >= hoje) lista.push({ id, nome: f.nome, valor: f.valor, data, vencimento: data, sentido: f.tipo === 'entrada' ? 'entrada' : 'saida', fonte: 'fixo', categoria: f.categoria })
    }
  }
  const salarioFixo = fixos.some(f => !f.pausado && f.categoria === 'Salário' && f.tipo !== 'entrada')
  for (let mes = hoje.slice(0, 7); mes <= ate.slice(0, 7) && !salarioFixo; mes = deslocar(mes, 1)) {
    for (const f of folhaDoMes(empresa, itens, mes)) {
      // Dia de pagar já passou e não há anotação: pode ter sido pago. Fica a confirmar, fora da conta.
      if (f.data < hoje) aConfirmar.push({ ...f, vencimento: f.data })
      else if (f.data <= ate) lista.push({ ...f, vencimento: f.data })
    }
  }
  return { lista: lista.sort(porData), fora: fora.sort(porData), aConfirmar }
}

// Aplica os eventos dia a dia a partir do saldo. Sem saldo conhecido, mostra a variação a partir de zero.
export function rodar(saldo, lista, hoje, dias) {
  const porDia = new Map()
  for (const e of lista) {
    const dia = porDia.get(e.data) || { entra: 0, sai: 0 }
    dia[e.sentido === 'entrada' ? 'entra' : 'sai'] += e.valor
    porDia.set(e.data, dia)
  }
  let atual = saldo ?? 0
  const pontos = Array.from({ length: dias + 1 }, (_, n) => {
    const data = somarDias(hoje, n)
    const { entra, sai } = porDia.get(data) || { entra: 0, sai: 0 }
    atual += entra - sai
    if (!Number.isSafeInteger(atual)) throw new RangeError('Projeção fora do intervalo de centavos.')
    return { data, entra, sai, saldo: atual }
  })
  const entrar = soma(lista.filter(e => e.sentido === 'entrada')), sair = soma(lista.filter(e => e.sentido === 'saida'))
  const menor = pontos.reduce((m, p) => p.saldo < m.saldo ? p : m)
  return { pontos, entrar, sair, final: atual, menor, falta: saldo == null ? null : pontos.find(p => p.saldo < 0) || null }
}

export function projetar(empresa, todos, hoje, dias, fixos) {
  const saldo = saldoEm(empresa, todos, hoje)
  const e = eventos(empresa, todos, hoje, somarDias(hoje, dias), fixos)
  return { saldo, conhecido: saldo != null, dias, hoje, ...e, ...rodar(saldo, e.lista, hoje, dias) }
}

// O mês, dia a dia: até hoje o que aconteceu; depois, o que está previsto. Saldo inicial + entradas − saídas = saldo final.
export function diario(empresa, todos, mes, hoje, fixos) {
  const itens = doNegocio(todos)
  const ler = leitor(empresa, itens)
  const conhecido = saldoEm(empresa, todos, hoje) != null
  const inicio = mes + '-01', fim = fimDoMes(mes)
  const dias = new Map()
  const por = (data, sentido, valor, previsto) => {
    const chave = data + (previsto ? '+' : '')
    const d = dias.get(chave) || { data, previsto, entra: 0, sai: 0 }
    d[sentido === 'entrada' ? 'entra' : 'sai'] += valor
    dias.set(chave, d)
  }
  for (const i of itens) if (ehCaixa(i) && i.data.startsWith(mes) && i.data <= hoje && (!conhecido || ler(i))) por(i.data, i.tipo, i.valor, false)
  let inicial = conhecido ? saldoEm(empresa, todos, somarDias(inicio, -1)) : 0
  if (fim >= hoje) {
    const { lista } = eventos(empresa, todos, hoje, fim, fixos)
    if (inicio > hoje) inicial = (conhecido ? saldoEm(empresa, todos, hoje) : 0) + soma(lista.filter(e => e.data < inicio), e => e.sentido === 'entrada' ? e.valor : -e.valor)
    for (const e of lista) if (e.data >= inicio) por(e.data, e.sentido, e.valor, true)
  }
  let saldo = inicial
  const linhas = [...dias.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([, d]) => ({ ...d, saldo: saldo += d.entra - d.sai }))
  const parte = previsto => { const l = linhas.filter(d => d.previsto === previsto); return { entra: soma(l, d => d.entra), sai: soma(l, d => d.sai) } }
  return { conhecido, inicial, linhas, realizado: parte(false), previsto: parte(true), final: saldo }
}

export function mensal(empresa, todos, mes, hoje, quantos = 6) {
  return Array.from({ length: quantos }, (_, n) => deslocar(mes, n - quantos + 1)).filter(m => m <= hoje.slice(0, 7)).map(m => {
    const itens = doNegocio(todos), ler = leitor(empresa, itens)
    const conhecido = saldoEm(empresa, todos, hoje) != null
    const do_mes = itens.filter(i => ehCaixa(i) && i.data.startsWith(m) && i.data <= hoje && (!conhecido || ler(i)))
    const entra = soma(do_mes.filter(i => i.tipo === 'entrada')), sai = soma(do_mes.filter(i => i.tipo === 'saida'))
    const inicial = conhecido ? saldoEm(empresa, todos, somarDias(m + '-01', -1)) : null
    return { mes: m, inicial, entra, sai, final: inicial == null ? null : inicial + entra - sai }
  })
}

// Uma lista só com movimentos, contas, vendas e transferências. `soma` diz se a linha entra nos totais:
// compromisso quitado não soma, porque o pagamento dele já aparece como movimento.
export function lancamentos(empresa, todos, hoje) {
  const itens = doNegocio(todos)
  const linhas = []
  for (const i of itens) {
    if (ehCaixa(i)) linhas.push({ chave: i.id, id: i.id, nome: i.nome, data: i.data, valor: i.valor, sentido: i.tipo, classe: i.tipo, situacao: i.data > hoje ? 'previsto' : 'realizado', soma: true,
      categoria: i.categoria, contatoId: i.contatoId, bancoId: i.bancoId, centro: i.centro, natureza: i.natureza, item: i })
    if (i.tipo === 'transferencia') linhas.push({ chave: i.id, id: i.id, nome: i.nome, data: i.data, valor: i.valor, sentido: 'entre', classe: 'transferencia', situacao: i.data > hoje ? 'previsto' : 'realizado', soma: false, categoria: 'Transferência', bancoId: i.bancoId, destinoId: i.destinoId, item: i })
    if (i.tipo === 'conta' || i.tipo === 'divida') for (const p of parcelasDe(i).slice(0, i.pagas ?? 0)) linhas.push({ chave: i.id + '#' + p.numero, id: i.id, nome: i.nome, data: p.data, valor: p.valor, numero: p.numero, parcelas: p.parcelas, sentido: 'saida', classe: i.cartaoId ? 'cartao' : 'pagar', situacao: 'quitado', soma: false,
      categoria: i.categoria, contatoId: i.contatoId, centro: i.centro, natureza: i.natureza, item: i })
  }
  const porId = new Map(itens.map(i => [i.id, i]))
  for (const p of calcular(itens, hoje.slice(0, 7), hoje).agenda) {
    const i = porId.get(p.id)
    linhas.push({ chave: p.id + '#' + p.numero, id: p.id, nome: p.nome, data: p.data, valor: p.valor, total: p.total, numero: p.numero, parcelas: p.parcelas, sentido: 'saida', classe: i.cartaoId ? 'cartao' : 'pagar', situacao: p.atrasada ? 'atrasado' : 'previsto', soma: true,
      proxima: p.numero === (i.pagas ?? 0) + 1, categoria: i.categoria, contatoId: i.contatoId, centro: i.centro, natureza: i.natureza, item: i })
  }
  for (const r of aReceber(empresa, itens, hoje)) linhas.push({ chave: r.id, id: r.id, nome: r.nome, data: r.data, valor: r.valor, total: r.recebido && !r.recebida ? r.total : undefined, sentido: 'entrada', classe: 'receber', situacao: r.recebida ? 'quitado' : r.atrasada ? 'atrasado' : 'previsto', soma: !r.recebida,
    numero: r.numero, parcelas: r.parcelas, proxima: true, categoria: r.categoria || 'Vendas', contatoId: r.contatoId, centro: r.centro, venda: r })
  for (const f of eventos(empresa, todos, hoje, hoje).aConfirmar) linhas.push({ chave: f.id, id: f.id, nome: f.nome, data: f.data, valor: f.valor, sentido: 'saida', classe: 'equipe', situacao: 'desconhecido', soma: false, categoria: 'Salário', pessoa: f.pessoa })
  return linhas.sort((a, b) => porData(b, a))
}

export function totais(linhas) {
  const t = { entrou: 0, saiu: 0, receber: 0, pagar: 0 }
  for (const l of linhas) {
    if (!l.soma) continue
    const feito = l.situacao === 'realizado'
    t[l.sentido === 'entrada' ? feito ? 'entrou' : 'receber' : feito ? 'saiu' : 'pagar'] += l.valor
  }
  return t
}
