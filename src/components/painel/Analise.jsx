import { useState } from 'react'
import { PiArrowRight, PiArrowUp, PiBell, PiBellFill, PiCalendarDotsFill, PiChartDonutFill, PiCopyFill, PiRepeatFill, PiWarningCircleFill, PiChartBar } from 'react-icons/pi'
import { moeda } from './regras/financas.js'
import { saldoBanco } from './regras/bancos.js'
import { categorias, curta, deslocar } from './regras/dados.js'
import { calcular } from './regras/motor.js'
import { nomeDoServico } from './regras/servicos.js'
import { alertasDe, normalizar } from './regras/alertas.js'
import { Selo } from './Icones'
import './estilos/Analise.css'

const rotulos = {
  atraso: 'Em atraso', prazo: 'Vencimento próximo', orcamento: 'Orçamento',
  duplicada: 'Possível duplicidade', recorrente: 'Possível recorrência', atipica: 'Gasto atípico',
}
const sinais = { atraso: PiWarningCircleFill, prazo: PiCalendarDotsFill, orcamento: PiChartDonutFill, duplicada: PiCopyFill, recorrente: PiRepeatFill }
const perguntas = ['Quanto sobrou?', 'Onde mais gastei?', 'O que vence agora?', 'Há gastos repetidos?', 'Como está o orçamento?', 'Quanto vai sobrar?', 'Quanto devo no cartão?']
const periodo = mes => new Date(mes + '-01T12:00').toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })

function responder(texto, itens, mes, hoje, mostrar) {
  const q = normalizar(texto)
  const anterior = /mes (passado|anterior)|ultimo mes/.test(q)
  const seguinte = /proximo mes|mes que vem|mes seguinte/.test(q)
  const referencia = anterior ? deslocar(mes, -1) : seguinte ? deslocar(mes, 1) : mes
  const r = calcular(itens, referencia, hoje)
  const contexto = periodo(referencia) + ' · '
  if (/previs|projec|depois de pagar|vai sobrar/.test(q)) return contexto+'Resultado após pagar as pendências deste mês: '+mostrar(r.saldo-r.pendente)+'. Considerei entradas e saídas registradas e compromissos desse mês.'
  if (/invest|aplicad/.test(q)) return 'Investimentos cadastrados: '+mostrar(itens.filter(i=>i.tipo==='investimento').reduce((s,i)=>s+i.valor,0))+'.'
  if (/saldo.*banc|nas contas/.test(q)) return 'Total das contas bancárias: '+mostrar(itens.filter(i=>i.tipo==='banco').reduce((s,b)=>s+saldoBanco(b,itens),0))+'.'
  if (/fatura|cartao|cartoes/.test(q)){
    const compras = new Set(itens.filter(i=>i.cartaoId).map(i=>i.id))
    return contexto+'Faturas em aberto: '+mostrar(r.agenda.filter(p=>compras.has(p.id)&&p.data.startsWith(referencia)).reduce((s,p)=>s+p.valor,0))+'.'
  }
  if (/metas?|objetivo/.test(q)){
    const metas = itens.filter(i=>i.tipo==='meta')
    return metas.map(i=>i.nome+' · faltam '+mostrar(Math.max(i.alvo-i.valor,0))).join('\n')||'Nenhuma meta cadastrada nesta área.'
  }
  const categoria = categorias.find(c => (' ' + q + ' ').includes(' ' + normalizar(c) + ' '))
  if (/atras|vencid/.test(q)) return 'Total em atraso até ontem: ' + mostrar(r.vencidos) + '.'
  if (/venc|proxim|a pagar/.test(q)) {
    const proxima = r.agenda.find(i => !i.atrasada)
    if (/a pagar|mes/.test(q)) return contexto + 'Em aberto no mês: ' + mostrar(r.pendente) + '.'
    return proxima ? 'Próximo vencimento: ' + proxima.nome + ' em ' + curta(proxima.data) + ' · ' + mostrar(proxima.valor)
      : 'Não há próximos vencimentos cadastrados.'
  }
  if (/duplic|repet|recorr|atipic|alerta|orcament|limit/.test(q)) {
    const tipos = /orcament|limit/.test(q) ? ['orcamento'] : /atipic/.test(q) ? ['atipica']
      : /duplic/.test(q) ? ['duplicada'] : /recorr/.test(q) ? ['recorrente']
        : /repet/.test(q) ? ['duplicada', 'recorrente'] : Object.keys(rotulos)
    if (tipos.includes('orcamento') && tipos.length === 1 && !itens.some(i => i.tipo === 'limite')) {
      return 'Você ainda não definiu limites de gastos.'
    }
    const avisos = alertasDe(itens, referencia, hoje).filter(i => tipos.includes(i.tipo))
    return contexto + (avisos.length ? avisos.map(i => rotulos[i.tipo] + ' · ' + i.titulo + ' · ' + mostrar(i.valor)).join('\n')
      : 'Nenhum alerta desse tipo nos registros disponíveis.')
  }
  if (/divid|devendo|devo/.test(q)) return 'Saldo das dívidas parceladas em aberto: ' + mostrar(r.dividas) + '.'
  if (/patrimonio|liquido/.test(q)) return 'Patrimônio líquido atual: ' + mostrar(r.liquido) + '.'
  if (/entrou|entrada|ganhei|recebi|receita/.test(q)) return contexto + 'Entradas: ' + mostrar(r.entradas) + '.'
  if (categoria) return contexto + 'Gastos em ' + categoria + ': ' + mostrar(r.gastos.find(g => g.categoria === categoria)?.valor ?? 0) + '.'
  if (/mais gast|maior|onde|categoria/.test(q)) {
    const maior = r.gastos[0]
    return contexto + (maior ? 'A maior despesa por categoria foi ' + maior.categoria + ' · ' + mostrar(maior.valor)
      : 'Sem saídas registradas.')
  }
  const termo = q.match(/(?:gastei|gastos|paguei|despesas) (?:com|em|na|no|para) (.+)/)?.[1]
    ?.replace(/ (?:no |neste |esse |este )?(?:mes passado|mes anterior|mes que vem|mes seguinte|proximo mes|mes|este mes|ultimo mes)$/, '')
  if(termo && !/^(este |esse |ultimo )?mes( passado| anterior)?$/.test(termo)){
    const nomes = termo==='delivery'?['delivery','ifood','rappi','99food','keeta','aiqfome']: [termo]
    const registros = itens.filter(i=>i.tipo==='saida'&&i.data.startsWith(referencia)&&nomes.some(n=>normalizar(i.nome+' '+(nomeDoServico(i)||'')).includes(n)))
    return contexto+(registros.length ? registros.length+' lançamento(s) com “'+termo+'”: '+mostrar(registros.reduce((s,i)=>s+i.valor,0)) : 'Não encontrei saídas com “'+termo+'” nos registros.')
  }
  if (/gast|said|saiu|despes/.test(q)) return contexto + 'Saídas: ' + mostrar(r.saidas) + '.'
  if (/sald|sobr|resultado/.test(q)) return contexto + 'Saldo: ' + mostrar(r.saldo) + ' (entradas menos saídas).'
  return 'Posso consultar saldo, entradas, gastos por categoria, dívidas e alertas. Tente “Quanto gastei com transporte no mês passado?”'
}

function Assistente({ itens, mes, hoje, mostrar }) {
  const [pergunta, definir] = useState('')
  const [todas, setTodas] = useState(false)
  const lista = perguntas.filter(p => p !== pergunta).slice(0, todas ? undefined : 3)
  return <section className="as" data-conversa={pergunta ? '' : undefined}>
    {!pergunta && <div className="as-abre">
      <img src="/favicon.png" alt="" width="72" height="72" />
      <h2>O que você quer saber?</h2>
      <p>Respondo com base nos seus registros, sem usar IA.</p>
    </div>}
    <div aria-live="polite">
      {pergunta && <div className="ts-resposta">
        <b>{pergunta}</b>
        <div><img src="/favicon.png" alt="" width="36" height="36" /><p>{responder(pergunta, itens, mes, hoje, mostrar)}</p></div>
      </div>}
    </div>
    <form onSubmit={e => {
      e.preventDefault()
      definir(e.currentTarget.elements.pergunta.value.trim())
      e.currentTarget.reset()
    }}>
      <input name="pergunta" aria-label="Pergunta sobre suas finanças" placeholder="Quanto gastei com casa?" required maxLength={160} autoComplete="off" />
      <button type="submit" aria-label="Consultar"><PiArrowUp /></button>
    </form>
    <div className="as-ideias">
      {lista.map(p => <button key={p} onClick={() => definir(p)}>{p}<PiArrowRight aria-hidden="true" /></button>)}
      <button className="as-mais" aria-expanded={todas} onClick={() => setTodas(!todas)}>{todas ? 'Ver menos' : 'Ver mais perguntas'}</button>
    </div>
  </section>
}

function Relatorio({ itens, mes, hoje, mostrar, oculto }) {
  const antes = deslocar(mes, -1)
  const atual = calcular(itens, mes, hoje)
  const anterior = calcular(itens, antes, hoje)
  const previsao = [0,1,2].map(n=>{
    const ref = deslocar(mes,n)
    const r = calcular(itens,ref,hoje)
    return {ref,resultado:r.saldo-r.pendente,aberto:r.pendente}
  })
  const categoriasMes = [...new Set([...atual.gastos, ...anterior.gastos].map(i => i.categoria))]
  const despesas = (r, c) => r.gastos.find(g => g.categoria === c)?.valor ?? 0
  function linha(nome, a, b) {
    const delta = b - a
    return <div className="ts-comparacao" key={nome}>
      <b>{nome}</b><span>{mostrar(a)}</span><span>{mostrar(b)}</span>
      {!oculto && <small>{delta === 0 ? 'Sem variação' : (delta > 0 ? 'Aumento de ' : 'Queda de ') + moeda(Math.abs(delta))}</small>}
    </div>
  }
  return <section className="fin-card ts-analise">
    <h2><PiChartBar /> Comparativo mensal</h2>
    <p>Valores registrados em cada mês. Meses sem lançamentos aparecem zerados.</p>
    <div className="ts-comparacao ts-periodos"><b>Indicador</b><span>{periodo(antes)}</span><span>{periodo(mes)}</span></div>
    {linha('Entradas', anterior.entradas, atual.entradas)}
    {linha('Saídas', anterior.saidas, atual.saidas)}
    {linha('Saldo', anterior.saldo, atual.saldo)}
    <h2>Próximos três meses</h2>
    <p>Resultado de cada mês com as entradas e saídas registradas, descontando as contas e parcelas em aberto daquele mês. Sem saldo anterior.</p>
    <div className="ft-previsao">{previsao.map(i=><div key={i.ref}>
      <small>{periodo(i.ref)}</small><b>{mostrar(i.resultado)}</b><small>A pagar · {mostrar(i.aberto)}</small>
    </div>)}</div>
    <h2>Saídas por categoria</h2>
    {!categoriasMes.length && <p>Não há saídas nesses dois meses.</p>}
    {categoriasMes.map(c => linha(c, despesas(anterior, c), despesas(atual, c)))}
  </section>
}

export function Analise({ itens, mes, hoje, oculto, area, navegar }) {
  const mostrar = valor => oculto ? '••••' : moeda(valor)
  const props = { itens, mes, hoje, mostrar, oculto }
  if (area === 'assistente') return <Assistente {...props} />
  if (area === 'relatorios') return <Relatorio {...props} />
  const avisos = alertasDe(itens, mes, hoje)
  return <section className="fin-card ts-analise">
    <h2><PiBell /> Pontos de atenção</h2>
    <p>Vencidos e próximos sete dias, além dos padrões e limites do mês selecionado. Confira os registros antes de fazer alterações.</p>
    {!avisos.length && <p>Nenhum alerta nos dados disponíveis.</p>}
    {avisos.map((a, i) => <div key={i} className="ts-aviso">
      <Selo icone={sinais[a.tipo] || PiBellFill} tom={['atraso', 'duplicada'].includes(a.tipo) ? 'rosa' : 'ambar'} />
      <div>
        <small data-tipo={a.tipo}>{rotulos[a.tipo]}</small>
        <b>{a.titulo}</b>
        <p>{a.detalhe}</p>
      </div>
      <button className="fin-link" aria-label={'Ver registros de ' + a.titulo} onClick={() => navegar(a.destino)}>
        {mostrar(a.valor)} <PiArrowRight />
      </button>
    </div>)}
  </section>
}
