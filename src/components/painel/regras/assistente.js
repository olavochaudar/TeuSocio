// Entende a pergunta e devolve a resposta em partes; a tela decide como desenhar.
// { rotulo, valor?, texto?, linhas?: [{ nome, detalhe?, valor, parte? }], ir?: [área, texto do botão] }
// Valores em centavos. `parte` vai de 0 a 1 e vira barra.
import { saldoBanco } from './bancos.js'
import { categorias, curta, deslocar } from './dados.js'
import { calcular } from './motor.js'
import { nomeDoServico } from './servicos.js'
import { alertasDe, normalizar } from './alertas.js'

export const rotulos = {
  atraso: 'Em atraso', prazo: 'Vencimento próximo', orcamento: 'Orçamento',
  duplicada: 'Possível duplicidade', recorrente: 'Possível recorrência', atipica: 'Gasto atípico',
}

const LINHAS = 4
const somar = (lista, ler = i => i.valor) => lista.reduce((s, i) => s + ler(i), 0)
const lancamentos = lista => [...lista].sort((a, b) => b.valor - a.valor).slice(0, LINHAS)
  .map(i => ({ nome: i.nome, detalhe: curta(i.data), valor: i.valor }))
const extrato = ['movimentos', 'Ver no extrato']

export function nomeDoMes(mes) {
  const texto = new Date(mes + '-01T12:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return texto[0].toUpperCase() + texto.slice(1)
}

export function responder(texto, itens, mes, hoje) {
  const q = normalizar(texto)
  const anterior = /mes (passado|anterior)|ultimo mes/.test(q)
  const seguinte = /proximo mes|mes que vem|mes seguinte/.test(q)
  const referencia = anterior ? deslocar(mes, -1) : seguinte ? deslocar(mes, 1) : mes
  const r = calcular(itens, referencia, hoje)
  const no = nome => nome + ' · ' + nomeDoMes(referencia)
  const doTipo = tipo => itens.filter(i => i.tipo === tipo)
  const saidas = doTipo('saida').filter(i => i.data.startsWith(referencia))

  if (/previs|projec|depois de pagar|vai sobrar/.test(q)) return {
    rotulo: no('Previsão'), valor: r.saldo - r.pendente, texto: 'É o que sobra depois de pagar o que está em aberto no mês.',
    linhas: [{ nome: 'Saldo registrado', valor: r.saldo }, { nome: 'Ainda a pagar', valor: r.pendente }], ir: ['relatorios', 'Ver relatórios'],
  }
  if (/invest|aplicad/.test(q)) return { rotulo: 'Investimentos cadastrados', valor: somar(doTipo('investimento')) }
  if (/saldo.*banc|nas contas/.test(q)) {
    const contas = doTipo('banco')
    return {
      rotulo: 'Total nas contas bancárias', valor: somar(contas, b => saldoBanco(b, itens, hoje)),
      linhas: contas.slice(0, LINHAS).map(b => ({ nome: b.nome, valor: saldoBanco(b, itens, hoje) })), ir: ['bancos', 'Ver contas e cartões'],
    }
  }
  if (/fatura|cartao|cartoes/.test(q)) {
    const compras = new Set(itens.filter(i => i.cartaoId).map(i => i.id))
    return {
      rotulo: no('Faturas em aberto'), valor: somar(r.agenda.filter(p => compras.has(p.id) && p.data.startsWith(referencia))),
      ir: ['bancos', 'Ver contas e cartões'],
    }
  }
  if (/metas?|objetivo/.test(q)) {
    const metas = doTipo('meta')
    if (!metas.length) return { rotulo: 'Metas', texto: 'Nenhuma meta cadastrada nesta área.', ir: ['metas', 'Criar uma meta'] }
    return {
      rotulo: 'Quanto falta para suas metas',
      linhas: metas.map(i => ({ nome: i.nome, valor: Math.max(i.alvo - i.valor, 0), parte: i.alvo > 0 ? i.valor / i.alvo : 0 })), ir: ['metas', 'Ver metas'],
    }
  }
  const categoria = [...new Set([...categorias, ...itens.map(i => i.categoria).filter(Boolean)])].find(c => (' ' + q + ' ').includes(' ' + normalizar(c) + ' '))
  if (/atras|vencid/.test(q)) return {
    rotulo: 'Em atraso até ontem', valor: r.vencidos,
    linhas: r.agenda.filter(p => p.atrasada).slice(0, LINHAS).map(p => ({ nome: p.nome, detalhe: curta(p.data), valor: p.valor })), ir: ['contas', 'Ver contas'],
  }
  if (/venc|proxim|a pagar/.test(q)) {
    if (/a pagar|mes/.test(q)) return {
      rotulo: no('Em aberto'), valor: r.pendente,
      linhas: r.agenda.filter(p => p.data.startsWith(referencia)).slice(0, LINHAS).map(p => ({ nome: p.nome, detalhe: curta(p.data), valor: p.valor })), ir: ['contas', 'Ver contas'],
    }
    const [proxima, ...depois] = r.agenda.filter(i => !i.atrasada).slice(0, LINHAS)
    return proxima ? {
      rotulo: 'Próximo vencimento', valor: proxima.valor, texto: proxima.nome + ', em ' + curta(proxima.data).replace(/\.$/, '') + '.',
      linhas: depois.map(p => ({ nome: p.nome, detalhe: curta(p.data), valor: p.valor })), ir: ['contas', 'Ver contas'],
    } : { rotulo: 'Próximo vencimento', texto: 'Não há próximos vencimentos cadastrados.' }
  }
  if (/duplic|repet|recorr|atipic|alerta|orcament|limit/.test(q)) {
    if (/orcament|limit/.test(q)) {
      const limites = doTipo('limite')
      if (!limites.length) return { rotulo: 'Orçamento', texto: 'Você ainda não definiu limites de gastos.', ir: ['orcamento', 'Definir limites'] }
      const usos = limites.map(l => ({ l, gasto: somar(saidas.filter(s => s.area === l.area && s.categoria === l.categoria)) }))
      const passou = usos.filter(u => u.gasto > u.l.valor).length
      return {
        rotulo: no('Orçamento'), texto: passou ? passou + (passou === 1 ? ' categoria passou' : ' categorias passaram') + ' do limite.' : 'Nenhuma categoria passou do limite.',
        linhas: usos.map(({ l, gasto }) => ({ nome: l.categoria, valor: gasto, de: l.valor, parte: l.valor > 0 ? gasto / l.valor : 0 })), ir: ['orcamento', 'Ver orçamento'],
      }
    }
    const tipos = /atipic/.test(q) ? ['atipica'] : /duplic/.test(q) ? ['duplicada'] : /recorr/.test(q) ? ['recorrente']
      : /repet/.test(q) ? ['duplicada', 'recorrente'] : Object.keys(rotulos)
    const avisos = alertasDe(itens, referencia, hoje).filter(i => tipos.includes(i.tipo))
    const nome = no(/repet/.test(q) ? 'Gastos repetidos' : tipos.length === 1 ? rotulos[tipos[0]] : 'Alertas')
    if (!avisos.length) return { rotulo: nome, texto: 'Nenhum alerta desse tipo nos registros disponíveis.' }
    return { rotulo: nome, linhas: avisos.map(i => ({ nome: i.titulo, detalhe: rotulos[i.tipo], valor: i.valor })), ir: ['alertas', 'Ver alertas'] }
  }
  if (/divid|devendo|devo/.test(q)) return { rotulo: 'Dívidas parceladas em aberto', valor: r.dividas, ir: ['dividas', 'Ver dívidas'] }
  if (/patrimonio|liquido/.test(q)) return {
    rotulo: 'Patrimônio líquido atual', valor: r.liquido,
    linhas: [{ nome: 'O que você tem', valor: r.ativos }, { nome: 'O que você deve', valor: r.passivos }], ir: ['patrimonio', 'Ver patrimônio'],
  }
  if (/entrou|entrada|ganhei|recebi|receita/.test(q)) return {
    rotulo: no('Entradas'), valor: r.entradas, linhas: lancamentos(doTipo('entrada').filter(i => i.data.startsWith(referencia))), ir: extrato,
  }
  if (categoria) return {
    rotulo: no('Gastos em ' + categoria), valor: r.gastos.find(g => g.categoria === categoria)?.valor ?? 0,
    linhas: lancamentos(saidas.filter(i => i.categoria === categoria)), ir: extrato,
  }
  if (/mais gast|maior|onde|categoria/.test(q)) {
    const maior = r.gastos[0]
    if (!maior) return { rotulo: no('Maior gasto'), texto: 'Sem saídas registradas.' }
    return {
      rotulo: no('Maior gasto'), valor: maior.valor, texto: maior.categoria + ' foi a categoria que mais pesou.',
      linhas: r.gastos.slice(0, LINHAS).map(g => ({ nome: g.categoria, valor: g.valor, parte: g.valor / r.saidas })), ir: extrato,
    }
  }
  const termo = q.match(/(?:gastei|gastos|paguei|despesas) (?:com|em|na|no|para) (.+)/)?.[1]
    ?.replace(/ (?:no |neste |esse |este )?(?:mes passado|mes anterior|mes que vem|mes seguinte|proximo mes|mes|este mes|ultimo mes)$/, '')
  if (termo && !/^(este |esse |ultimo )?mes( passado| anterior)?$/.test(termo)) {
    const nomes = termo === 'delivery' ? ['delivery', 'ifood', 'rappi', '99food', 'keeta', 'aiqfome'] : [termo]
    const registros = saidas.filter(i => nomes.some(n => normalizar(i.nome + ' ' + (nomeDoServico(i) || '')).includes(n)))
    if (!registros.length) return { rotulo: no('Gastos com “' + termo + '”'), texto: 'Não encontrei saídas com esse nome nos registros.' }
    return {
      rotulo: no('Gastos com “' + termo + '”'), valor: somar(registros),
      texto: registros.length + (registros.length === 1 ? ' lançamento.' : ' lançamentos.'), linhas: lancamentos(registros), ir: extrato,
    }
  }
  if (/gast|said|saiu|despes/.test(q)) return { rotulo: no('Saídas'), valor: r.saidas, linhas: lancamentos(saidas), ir: extrato }
  if (/sald|sobr|resultado/.test(q)) return {
    rotulo: no('Saldo'), valor: r.saldo, texto: 'Entradas menos saídas do mês.',
    linhas: [{ nome: 'Entradas', valor: r.entradas }, { nome: 'Saídas', valor: r.saidas }], ir: extrato,
  }
  return {
    rotulo: 'Não entendi essa pergunta',
    texto: 'Posso consultar saldo, entradas, gastos por categoria, contas, metas, dívidas e alertas. Tente “Quanto gastei com transporte no mês passado?”',
  }
}
