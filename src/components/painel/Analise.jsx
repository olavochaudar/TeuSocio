import { PiArrowRight, PiBell, PiBellFill, PiCalendarDotsFill, PiChartDonutFill, PiCopyFill, PiRepeatFill, PiWarningCircleFill, PiChartBar } from 'react-icons/pi'
import { moeda } from './regras/financas.js'
import { deslocar } from './regras/dados.js'
import { calcular } from './regras/motor.js'
import { alertasDe } from './regras/alertas.js'
import { rotulos } from './regras/assistente.js'
import { Assistente } from './Assistente'
import { Selo } from './Icones'
import { Resumo } from './Resumo'
import './estilos/Analise.css'

const sinais = { atraso: PiWarningCircleFill, prazo: PiCalendarDotsFill, orcamento: PiChartDonutFill, duplicada: PiCopyFill, recorrente: PiRepeatFill }
const periodo = mes => new Date(mes + '-01T12:00').toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })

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
  return <>
    <Resumo dados={[['Saldo de ' + periodo(mes), mostrar(atual.saldo)], ['Entradas', mostrar(atual.entradas)], ['Saídas', mostrar(atual.saidas)]]} />
    <section className="fin-card ts-analise">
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
  </>
}

export function Analise({ itens, mes, hoje, oculto, area, ativos, navegar }) {
  const mostrar = valor => oculto ? '••••' : moeda(valor)
  const props = { itens, mes, hoje, mostrar, oculto }
  if (area === 'assistente') return <Assistente {...props} {...{ ativos, navegar }} />
  if (area === 'relatorios') return <Relatorio {...props} />
  const avisos = alertasDe(itens, mes, hoje)
  const soma = tipo => avisos.reduce((s, a) => a.tipo === tipo ? s + a.valor : s, 0)
  const atraso = soma('atraso')
  return <>
    <Resumo dados={[['Vence em até 7 dias', mostrar(soma('prazo'))], ['Em atraso', mostrar(atraso), atraso > 0 && 'atraso'], ['Alertas', avisos.length]]} />
    <section className="fin-card ts-analise">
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
  </>
}
