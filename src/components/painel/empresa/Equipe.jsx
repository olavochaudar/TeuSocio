import { PiArrowUUpLeft, PiCheck, PiCheckCircle, PiPaperPlaneTilt, PiPencilSimple, PiPlus, PiUserFill } from 'react-icons/pi'
import { Selo } from '../Icones'
import { Resumo } from '../Resumo'
import { curta, iso } from '../regras/dados'
import { custoDe, minimoDe, taxaPatronal, vinculos } from '../regras/impostos'
import { chaveFolha, comImpostos, custoEquipe, pagoNaFolha } from '../regras/empresa'
import { nomeMes, porcento } from '../regras/texto'
import { comTarefas } from '../../../acesso/recursos'
import { Nota, Topo, Vazio } from './Pecas'

export function Equipe({ empresa, itens, hoje, mes, setMes, oculto, setOculto, dinheiro, setJanela, desfazer }) {
  const { equipe } = empresa
  const pagos = equipe.map(p => pagoNaFolha(p, mes, itens)).filter(Boolean)
  const clt = equipe.filter(p => p.vinculo === 'clt')
  const maxMei = mes >= '2027-01' ? 2 : 1
  const futuro = mes > hoje.slice(0, 7)
  return <>
    <Topo titulo="Funcionários" acao={['Nova pessoa', <PiPlus key="i" />, () => setJanela({ tipo: 'pessoa' })]} {...{ mes, setMes, hoje, oculto, setOculto }} />
    {equipe.length > 0 && <Resumo dados={[['Custo da equipe por mês', dinheiro(custoEquipe(empresa))], ['Salários', dinheiro(equipe.reduce((s, p) => s + p.salario, 0))],
      ['Já pago em ' + nomeMes(mes), dinheiro(pagos.reduce((s, i) => s + i.valor, 0))]]} />}
    {!equipe.length && <div className="fin-card fin-comeco"><h2>Quem trabalha com você?</h2><Vazio>Cadastre funcionários, sócios e prestadores. O app mostra quanto cada um custa de verdade, com encargos, férias e 13º.</Vazio>
      <button type="button" className="fin-btn" onClick={() => setJanela({ tipo: 'pessoa' })}><PiPlus />Cadastrar pessoa</button></div>}
    {empresa.regime === 'mei' && clt.length > maxMei && <Nota alerta>O MEI pode ter até {maxMei === 1 ? 'um funcionário' : 'dois funcionários'} em {mes.slice(0, 4)}. Você cadastrou {clt.length} com carteira assinada.</Nota>}
    {clt.some(p => p.salario < minimoDe(mes)) && <Nota alerta>Há salário abaixo do mínimo de {dinheiro(minimoDe(mes))} em {mes.slice(0, 4)}. Só vale para jornada menor que a integral.</Nota>}
    <div className="rg-grade">{equipe.map(p => {
      const c = custoDe(p, empresa)
      const pago = pagoNaFolha(p, mes, itens)
      const comecou = p.inicio.slice(0, 7) <= mes
      const [ano, m] = mes.split('-').map(Number)
      const dia = iso(new Date(ano, m - 1, Math.min(p.dia, new Date(ano, m, 0).getDate())))
      const atrasado = !pago && comecou && dia < hoje
      const linhas = [['Salário', p.salario], ['FGTS (8%)', c.fgts], ['INSS da empresa (' + porcento(taxaPatronal(empresa, p.vinculo) * 100) + ')', c.patronal], ['Reserva de férias e 13º', c.reservas]].filter(l => l[1] > 0)
      return <article className="fin-card rg-card" key={p.id} data-tom={pago ? 'pago' : atrasado ? 'perto' : 'longe'}>
        <div className="rg-topo"><Selo icone={PiUserFill} tom="azul" /><div><h2>{p.nome}</h2><small>{[p.cargo, vinculos[p.vinculo]].filter(Boolean).join(' · ')}</small></div>
          <div className="fin-acoes"><button type="button" aria-label={'Editar ' + p.nome} onClick={() => setJanela({ tipo: 'pessoa', item: p })}><PiPencilSimple /></button></div></div>
        <div className="rg-valor"><div><small>Custo por mês</small><strong>{dinheiro(c.total)}</strong></div>
          <span className="rg-prazo">{pago ? <><PiCheckCircle />Pago em {curta(pago.data)}</> : !comecou ? 'Começa em ' + curta(p.inicio) : (atrasado ? 'Era para ' : 'Pagar em ') + curta(dia)}</span></div>
        <div className="rg-botoes">{pago
          ? <button type="button" className="fin-link" onClick={() => desfazer(chaveFolha(p, mes), 'Pagamento desfeito.')}><PiArrowUUpLeft />Desfazer pagamento</button>
          : comecou && !futuro && <button type="button" className="rg-acao" onClick={() => setJanela({ tipo: 'folha', item: p })}><PiCheck />Anotar pagamento de {nomeMes(mes)}</button>}
          {comTarefas && <button type="button" className="fin-link" aria-label={'Passar tarefa para ' + p.nome} onClick={() => setJanela({ tipo: 'tarefa', pessoaId: p.id })}><PiPaperPlaneTilt />Passar tarefa</button>}</div>
        {p.vinculo !== 'prestador' && <details><summary>Ver a conta</summary>
          <dl className="em-conta">{linhas.map(([nome, v]) => <div key={nome}><dt>{nome}</dt><dd>{dinheiro(v)}</dd></div>)}
            <div data-total><dt>Custa para a empresa</dt><dd>{dinheiro(c.total)}</dd></div>
            <div><dt>Desconto de INSS da pessoa</dt><dd>− {dinheiro(c.inss)}</dd></div>
            <div><dt>A pessoa recebe</dt><dd>{dinheiro(c.liquido)}</dd></div></dl></details>}
      </article>
    })}</div>
    {equipe.length > 0 && <Nota>Estimativa. Não inclui Imposto de Renda, vale-transporte, faltas nem hora extra. O desconto de INSS usa a tabela de 2026: a de 2027 ainda não foi encontrada publicada.
      {!empresa.regime && (comImpostos ? ' Escolha o regime da empresa em Impostos para incluir o INSS da empresa.' : ' Também não inclui o INSS da empresa.')}
      {(empresa.regime === 'presumido' || empresa.regime === 'simples' && empresa.atividade === 'obras') && ' O INSS da empresa usa um risco de trabalho médio, de 2%; o seu pode ser de 1% a 3%.'}</Nota>}
  </>
}
