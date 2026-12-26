import { calcular } from './motor.js'
import { curta, deslocar, iso, areas } from './dados.js'

export function normalizar(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim()
}

export function alertasDe(itens, mes, hoje) {
  const lista = []
  const adicionar = (tipo, titulo, detalhe, valor, destino) =>
    lista.push({ tipo, titulo, detalhe, valor, destino })
  const fim = new Date(hoje + 'T12:00')
  fim.setDate(fim.getDate() + 7)
  const ate = iso(fim)
  const porId = new Map(itens.map(i => [i.id, i]))
  for (const p of calcular(itens, mes, hoje).agenda) {
    if (p.data > ate) break
    const item = porId.get(p.id)
    const prazo = p.atrasada ? 'Venceu em ' : p.data === hoje ? 'Vence hoje, ' : 'Vence em '
    const parcela = p.parcelas > 1 ? ' · Parcela ' + p.numero + '/' + p.parcelas : ''
    adicionar(p.atrasada ? 'atraso' : 'prazo', p.nome, prazo + curta(p.data) + parcela,
      p.valor, item.cartaoId ? 'cartoes' : item.tipo === 'conta' ? 'contas' : 'dividas')
  }

  const anteriores = [1, 2, 3].map(n => deslocar(mes, -n))
  const bases = new Map()
  const frequencias = new Map()
  const grupos = new Map()
  const totais = new Map()
  const chave = i => JSON.stringify([i.area, i.categoria])
  for (const i of itens) {
    if (i.tipo !== 'saida') continue
    const periodo = i.data.slice(0, 7)
    const categoria = chave(i)
    const nome = normalizar(i.nome) || i.nome
    const assinatura = JSON.stringify([categoria, nome, i.valor])
    if (anteriores.includes(periodo)) {
      if (!bases.has(categoria)) bases.set(categoria, [])
      bases.get(categoria).push(i.valor)
      if (!frequencias.has(assinatura)) frequencias.set(assinatura, new Set())
      frequencias.get(assinatura).add(periodo)
    }
    if (periodo !== mes) continue
    totais.set(categoria, (totais.get(categoria) ?? 0) + i.valor)
    const chaveDia = assinatura + i.data
    if (!grupos.has(chaveDia)) grupos.set(chaveDia, { item: i, assinatura, vezes: 0 })
    grupos.get(chaveDia).vezes++
  }

  for (const i of itens) {
    if (i.tipo !== 'limite' || i.valor <= 0) continue
    const gasto = totais.get(chave(i)) ?? 0
    if (gasto < 0.8 * i.valor) continue
    const estado = gasto > i.valor ? 'Acima do limite' : gasto === i.valor ? 'Limite atingido' : 'Perto do limite'
    adicionar('orcamento', i.categoria + ' · ' + areas[i.area], estado + ' mensal. Total gasto', gasto, 'orcamento')
  }

  const medianas = new Map()
  for (const [categoria, valores] of bases) {
    if (valores.length < 3) continue
    valores.sort((a, b) => a - b)
    const meio = Math.floor(valores.length / 2)
    medianas.set(categoria, (valores[meio] + valores[Math.floor((valores.length - 1) / 2)]) / 2)
  }
  const repetidos = new Set()
  for (const { item, assinatura, vezes } of grupos.values()) {
    const nome = item.nome + ' · ' + areas[item.area]
    if (vezes > 1) {
      adicionar('duplicada', nome, vezes + ' saídas iguais em ' + curta(item.data) + '. Confira cada registro.',
        item.valor, 'movimentos')
    }
    const meses = frequencias.get(assinatura)
    if (!repetidos.has(assinatura) && meses?.has(anteriores[0]) && meses.has(anteriores[1])) {
      repetidos.add(assinatura)
      adicionar('recorrente', nome, 'Mesmo valor em três meses consecutivos.', item.valor, 'movimentos')
    }
    const mediana = medianas.get(chave(item))
    if (mediana && item.valor >= 2 * mediana) {
      adicionar('atipica', nome, 'Pelo menos o dobro da mediana de ' + item.categoria +
        ' nos três meses anteriores. ' + curta(item.data), item.valor, 'movimentos')
    }
  }
  return lista
}
