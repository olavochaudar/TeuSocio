import { PiBankFill, PiCaretRight, PiChartDonutFill, PiScalesFill, PiStackFill, PiTargetFill } from 'react-icons/pi'
import { saldoBanco } from './regras/bancos'
import { IconeCategoria, Selo } from './Icones'
import './estilos/Resumos.css'

const NO_RESUMO = 4
const total = lista => lista.reduce((s, i) => s + i.valor, 0)
const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios)

// Contas, orçamento, metas e dívidas em uma lista só. A barra aparece onde existe um teto ou um objetivo.
export function SeuDinheiro({ itens, resumo, mes, hoje, tem, dinheiro, navegar }) {
  const de = tipo => itens.filter(i => i.tipo === tipo)
  const bancos = de('banco'), cartoes = de('cartao'), limites = de('limite'), metas = de('meta')
  const parcelas = resumo.agenda.filter(p => itens.find(i => i.id === p.id)?.tipo === 'divida').length
  const usado = limites.reduce((s, l) => s + total(itens.filter(i => i.tipo === 'saida' && i.categoria === l.categoria && i.area === l.area && i.data.startsWith(mes))), 0)
  const objetivo = metas.reduce((s, m) => s + m.alvo, 0)
  const linhas = [
    ['bancos', 'Contas bancárias', bancos.reduce((s, b) => s + saldoBanco(b, itens, hoje), 0), PiBankFill, 'verde',
      [plural(bancos.length, 'conta', 'contas'), cartoes.length > 0 && plural(cartoes.length, 'cartão', 'cartões')].filter(Boolean).join(' e ')],
    ['orcamento', 'Orçamento do mês', usado, PiChartDonutFill, 'ambar', limites.length ? 'Usados de ' + dinheiro(total(limites)) : 'Nenhum limite definido', total(limites)],
    ['metas', 'Guardado em metas', total(metas), PiTargetFill, 'azul', metas.length ? 'De ' + dinheiro(objetivo) : 'Nenhuma meta criada', objetivo],
    ['dividas', 'Dívidas em aberto', resumo.dividas, PiStackFill, 'rosa', parcelas ? (parcelas === 1 ? 'Falta ' : 'Faltam ') + plural(parcelas, 'parcela', 'parcelas') : 'Nenhuma parcela em aberto'],
    ['patrimonio', 'Patrimônio líquido', resumo.liquido, PiScalesFill, 'verde', 'Já sem as dívidas'],
  ].filter(l => tem(l[0]))
  return linhas.length > 0 && <section className="n-dinheiro">
    <h2>Seu dinheiro</h2>
    {linhas.map(([id, nome, valor, Icone, tom, detalhe, teto]) =>
      <button type="button" key={id} onClick={() => navegar(id)}>
        <Selo icone={Icone} tom={tom} />
        <span><b>{nome}</b><small>{detalhe}</small></span>
        <strong>{dinheiro(valor)}</strong><PiCaretRight aria-hidden="true" />
        {teto > 0 && dinheiro(1) !== '••••' && <progress data-tom={tom} data-passou={id === 'orcamento' && valor > teto || undefined} aria-label={nome} value={Math.min(valor, teto)} max={teto} />}
      </button>)}
  </section>
}

export function ParaOndeFoi({ gastos, mesNome, oculto, dinheiro, navegar }) {
  if (!gastos.length) return null
  const soma = total(gastos)
  const restante = gastos.slice(NO_RESUMO)
  return <section className="n-gastos">
    <header><h2>Para onde foi em {mesNome}</h2><button type="button" className="n-more" onClick={() => navegar('movimentos')}>Ver extrato</button></header>
    <ul>{gastos.slice(0, NO_RESUMO).map(({ categoria, valor }) => <li key={categoria}>
      <IconeCategoria categoria={categoria} />
      <span><b>{categoria}</b><small>{oculto ? '••' : Math.round(valor / soma * 100)}% das saídas</small></span>
      <strong>{dinheiro(valor)}</strong>
      {!oculto && <progress aria-hidden="true" value={valor} max={gastos[0].valor} />}
    </li>)}</ul>
    {restante.length > 0 && <p>Outras {restante.length === 1 ? 'saídas' : restante.length + ' categorias'} somam {dinheiro(total(restante))}.</p>}
  </section>
}
