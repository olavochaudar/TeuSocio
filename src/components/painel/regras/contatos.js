// Clientes e fornecedores: busca, organização da lista e histórico da ficha.
import { iso } from './dados.js'
import { normalizar } from './extrato.js'
import { aPagar, aReceber, contatoDe } from './empresa.js'

export const DIAS_PARADO = 60
export const PRAZO_MAXIMO = 365
export const filtros = { todos: 'Todos', atraso: 'Em atraso', aberto: 'Em aberto', parados: 'Parados', arquivados: 'Arquivados' }
export const ordens = { nome: 'Por nome', valor: 'Maior valor', recente: 'Mais recentes' }

export function somarDias(data, dias) {
  const d = new Date(data + 'T12:00')
  d.setDate(d.getDate() + dias)
  return iso(d)
}
const digitos = t => (t || '').replace(/\D/g, '')

// Cada palavra digitada precisa aparecer em algum lugar do cadastro. Só números também procura no telefone.
export function encontra(c, busca) {
  const texto = normalizar([c.nome, c.falar, c.oferece, c.nota, c.email].filter(Boolean).join(' '))
  const numero = digitos(busca)
  return normalizar(busca).split(/\s+/).every(p => texto.includes(p)) || (numero.length > 2 && !/[a-z]/i.test(busca) && digitos(c.telefone).includes(numero))
}
export function serve(c, ficha, filtro, hoje) {
  if (filtro === 'arquivados') return !!c.arquivado
  // Quem ainda deve ou tem a receber continua à vista, mesmo arquivado.
  if (filtro === 'atraso') return ficha.atrasado > 0
  if (filtro === 'aberto') return ficha.aberto > 0
  if (c.arquivado) return false
  return filtro !== 'parados' || (!!ficha.ultima && !ficha.aberto && ficha.ultima < somarDias(hoje, -DIAS_PARADO))
}
export function organizar(contatos, fichas, { busca = '', filtro = 'todos', ordem = 'nome', hoje }) {
  const nome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR')
  const f = c => fichas.get(c.id)
  return contatos.filter(c => serve(c, f(c), filtro, hoje) && encontra(c, busca)).sort((a, b) =>
    ordem === 'valor' ? f(b).total - f(a).total || nome(a, b) : ordem === 'recente' ? f(b).ultima.localeCompare(f(a).ultima) || nome(a, b) : nome(a, b))
}

// Tudo o que já entrou ou saiu com esta pessoa, do mais novo para o mais antigo, e o que está em aberto.
export function historicoDe(contato, empresa, itens, hoje) {
  const quem = contatoDe(empresa, itens)
  const vencimentos = new Map([...empresa.receber.map(r => [r.id, r.data]), ...itens.filter(i => i.tipo === 'conta' && (i.parcelas ?? 1) === 1).map(i => [i.id, i.data])])
  const feitos = itens.filter(i => (i.tipo === 'entrada' || i.tipo === 'saida') && quem(i) === contato.id).sort((a, b) => b.data.localeCompare(a.data))
  // Pontualidade só com o que tinha data marcada e foi quitado.
  let quitados = 0, noPrazo = 0
  for (const i of feitos) {
    const vence = !i.parcial && vencimentos.get(i.origem)
    if (!vence) continue
    quitados++
    if (i.data <= vence) noPrazo++
  }
  // Devolução ou outro lançamento no sentido contrário não entra nos totais de compra.
  const sentido = contato.tipo === 'cliente' ? 'entrada' : 'saida'
  const doSentido = feitos.filter(i => i.tipo === sentido && i.data <= hoje)
  const soma = l => l.reduce((s, i) => s + i.valor, 0)
  const umAno = somarDias(hoje, -365)
  const abertos = contato.tipo === 'cliente' ? aReceber(empresa, itens, hoje).filter(r => !r.recebida && r.contatoId === contato.id)
    : aPagar(itens, hoje).filter(p => itens.find(i => i.id === p.id)?.contatoId === contato.id)
  return { feitos, abertos, quitados, noPrazo, vezes: doSentido.length, media: doSentido.length ? Math.round(soma(doSentido) / doSentido.length) : 0,
    ano: soma(doSentido.filter(i => i.data > umAno)), primeira: feitos.at(-1)?.data || '', ultima: doSentido[0]?.data || '' }
}
export function porMes(feitos) {
  const meses = new Map()
  for (const i of feitos) meses.set(i.data.slice(0, 7), [...(meses.get(i.data.slice(0, 7)) || []), i])
  return [...meses]
}

// Número brasileiro com DDD, ou já com o código do país. Fora disso não há link, para não abrir conversa com a pessoa errada.
export function linkWhatsApp(telefone) {
  const n = digitos(telefone).replace(/^0+/, '')
  if ((telefone || '').trim().startsWith('+')) return n.length >= 10 && n.length <= 15 ? 'https://wa.me/' + n : ''
  if (n.length === 11 && n[2] === '9') return 'https://wa.me/55' + n
  return n.length === 13 && n.startsWith('55') ? 'https://wa.me/' + n : ''
}
export const repetido = (contatos, { id, tipo, nome }) => contatos.some(c => c.id !== id && c.tipo === tipo && normalizar(c.nome) === normalizar(nome))
