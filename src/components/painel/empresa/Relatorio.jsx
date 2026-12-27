import { Resumo } from '../Resumo'
import { deslocar } from '../regras/dados'
import { exportar } from '../regras/extrato'
import { doNegocio, historico, porContato, resultado } from '../regras/empresa'
import { nomeMes, porcento } from '../regras/texto'
import { Bloco, Topo, Vazio } from './Pecas'

export function Relatorio({ empresa, itens, hoje, mes, setMes, oculto, setOculto, dinheiro }) {
  const antes = deslocar(mes, -1)
  const [a, b] = [resultado(itens, antes), resultado(itens, mes)]
  const de = (r, nome) => r.linhas.find(l => l[0] === nome)?.[1] ?? 0
  const grupos = [...new Set([...a.linhas, ...b.linhas].map(l => l[0]))]
  const linhas = [['Receitas', a.entradas, b.entradas], ...grupos.map(n => [n, de(a, n), de(b, n)]), ['Resultado', a.saldo, b.saldo]]
  const meses = historico(itens, mes)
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
    <Resumo dados={[['Resultado de ' + nomeMes(mes), dinheiro(b.saldo), b.saldo < 0 && 'atraso'], ['Receitas', dinheiro(b.entradas)], ['Margem', b.margem == null ? 'Sem receitas' : oculto ? '••••' : porcento(b.margem)]]} />
    <Bloco titulo="Resultado do mês" detalhe="Pelo que entrou e saiu de verdade"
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
