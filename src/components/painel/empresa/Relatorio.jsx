import { Resumo } from '../Resumo'
import { deslocar } from '../regras/dados'
import { exportar } from '../regras/extrato'
import { doNegocio, historico, porContato, resultado } from '../regras/empresa'
import { nomeMes, porcento } from '../regras/texto'
import { dre } from '../regras/dre'
import { lancamentos, mensal } from '../regras/fluxo'
import { orcado } from '../regras/inteligencia'
import { baixarPlanilha } from '../regras/planilha'
import { abaDe } from './Lancamentos'
import { Bloco, Nota, Topo, Vazio } from './Pecas'

export function Relatorio({ empresa, itens, hoje, mes, setMes, oculto, setOculto, dinheiro, setJanela }) {
  const antes = deslocar(mes, -1)
  const [a, b] = [resultado(itens, antes, hoje), resultado(itens, mes, hoje)]
  const de = (r, nome) => r.linhas.find(l => l[0] === nome)?.[1] ?? 0
  const grupos = [...new Set([...a.linhas, ...b.linhas].map(l => l[0]))]
  const linhas = [['Receitas', a.entradas, b.entradas], ...grupos.map(n => [n, de(a, n), de(b, n)]), ['Resultado', a.saldo, b.saldo]]
  const meses = historico(itens, mes, 6, hoje)
  const d = dre(empresa, itens, mes)
  function excel() {
    const dinheiros = nomes => nomes.map((n, i) => [n, i ? 'dinheiro' : 'texto', i ? 17 : 30])
    baixarPlanilha([
      abaDe(lancamentos(empresa, itens, hoje).filter(l => l.data.startsWith(mes)), empresa, itens),
      { nome: 'Caixa por mês', colunas: dinheiros(['Mês', 'Saldo inicial', 'Entradas', 'Saídas', 'Saldo final']), linhas: mensal(empresa, itens, mes, hoje, 12).map(m => [m.mes, m.inicial, m.entra, m.sai, m.final]) },
      { nome: 'Lucro do mês', colunas: dinheiros(['Por competência, ' + mes, 'Valor']), linhas: d.grupos.map(g => [g.nome, g.valor]) },
      { nome: 'Centros de custo', colunas: dinheiros(['Centro', 'Vendas', 'Despesas', 'Resultado']), linhas: d.centros.map(c => [c.nome, c.receita, c.despesa, c.resultado]) },
      { nome: 'Orçamento', colunas: dinheiros(['Categoria', 'Limite', 'Saiu', 'Ainda vence', 'Total']), linhas: orcado(itens, mes, hoje).map(o => [o.categoria, o.limite, o.gasto, o.aberto, o.total]) },
    ], 'relatorio-' + mes)
  }
  const fichas = porContato(empresa, itens, hoje)
  const maiores = tipo => empresa.contatos.filter(c => c.tipo === tipo).map(c => [c, fichas.get(c.id).total]).filter(l => l[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 5)
  const extrato = doNegocio(itens).filter(i => ['entrada', 'saida'].includes(i.tipo) && i.data.startsWith(mes))
  const ranking = (titulo, tipo, vazio) => <Bloco titulo={titulo} detalhe="Soma de tudo o que foi anotado">
    {!maiores(tipo).length && <Vazio>{vazio}</Vazio>}
    <dl className="em-conta">{maiores(tipo).map(([c, valor]) => <div key={c.id}><dt>{c.nome}</dt><dd>{dinheiro(valor)}</dd></div>)}</dl>
  </Bloco>
  const tabela = (colunas, corpo) => <div className="em-rolagem"><table className="em-relatorio">
    <thead><tr>{colunas.map(c => <th scope="col" key={c}>{c}</th>)}</tr></thead>
    <tbody>{corpo.map(([nome, ...valores]) => <tr key={nome}><th scope="row">{nome}</th>{valores.map((v, i) => <td key={i}>{typeof v === 'number' ? dinheiro(v) : v}</td>)}</tr>)}</tbody>
  </table></div>
  return <>
    <Topo titulo="Relatórios da empresa" {...{ mes, setMes, hoje, oculto, setOculto }} />
    <Resumo dados={[['Lucro de ' + nomeMes(mes), dinheiro(d.resultado), d.resultado < 0 && 'atraso'], ['Saldo do caixa no mês', dinheiro(b.saldo)], ['Margem', d.margem == null ? 'Sem vendas' : oculto ? '••••' : porcento(d.margem)]]} />
    <Bloco titulo={'Lucro de ' + nomeMes(mes)} detalhe="Pelas vendas e despesas do mês, pagas ou não" acao={<button type="button" className="fin-link" onClick={excel}>Exportar Excel</button>}>
      <div className="em-dre">{d.grupos.map(g => g.total ? <div key={g.id} data-total><b>{g.nome}</b><strong data-baixo={g.valor < 0 || undefined}>{dinheiro(g.valor)}</strong></div>
        : <button type="button" key={g.id} disabled={!g.registros.length} onClick={() => setJanela({ tipo: 'origem', titulo: g.nome, registros: g.registros })}><b>{g.nome}</b><strong>{dinheiro(g.valor)}</strong></button>)}</div>
      {!oculto && d.margem != null && <p>{d.resultado >= 0 ? 'De cada R$ 100 vendidos, ficam R$ ' + Math.round(d.margem) + ' de lucro.' : 'As despesas do mês passaram das vendas.'}{d.equilibrio && ' Para empatar, a empresa precisa vender ' + dinheiro(d.equilibrio) + ' no mês.'}</p>}
      <Nota>Lucro não é dinheiro em caixa: uma venda a prazo já conta aqui, mas o dinheiro só entra depois. Empréstimo, aporte e retirada dos sócios ficam de fora. É um relatório de gestão e não substitui o do contador.</Nota>
      {d.limites.map(l => <Nota alerta key={l}>{l}</Nota>)}
    </Bloco>
    {d.centros.some(c => c.nome !== 'Sem centro de custo') && <Bloco titulo="Por centro de custo" detalhe="Vendas e despesas do mês, sem juros">{tabela(['Centro', 'Vendas', 'Despesas', 'Resultado'], d.centros.map(c => [c.nome, c.receita, c.despesa, c.resultado]))}</Bloco>}
    <Bloco titulo="Movimento do caixa" detalhe="Pelo que entrou e saiu de verdade"
      acao={extrato.length > 0 && <button type="button" className="fin-link" onClick={() => exportar(extrato, 'empresa-' + mes)}>Exportar CSV</button>}>
      {tabela(['', nomeMes(antes), nomeMes(mes)], linhas)}
    </Bloco>
    <Bloco titulo="Últimos 6 meses">{tabela(['Mês', 'Receitas', 'Despesas', 'Resultado'], meses.map(m => [nomeMes(m.mes), m.entradas, m.saidas, m.saldo]))}</Bloco>
    <div className="em-duas">
      {ranking('Quem mais comprou', 'cliente', 'Anote vendas com o cliente para ver a lista.')}
      {ranking('Quem mais recebeu de você', 'fornecedor', 'Anote compras com o fornecedor para ver a lista.')}
    </div>
  </>
}
