// Lista única da empresa: o que aconteceu, o que está previsto e o que falta confirmar, com busca, filtros e Excel.
import { useState } from 'react'
import { PiArrowUUpLeft, PiFunnel, PiPaperclip } from 'react-icons/pi'
import { IconeRegistro } from '../Icones'
import { curta } from '../regras/dados'
import { normalizar } from '../regras/extrato'
import { situacoes, totais } from '../regras/fluxo'
import { baixarPlanilha } from '../regras/planilha'
import { ultimoPagamento } from '../regras/motor'
import { Bloco, Vazio } from './Pecas'

const classes = { entrada: 'Entradas', saida: 'Saídas', receber: 'Vendas a receber', pagar: 'Contas a pagar', cartao: 'Compras no cartão', transferencia: 'Transferências', equipe: 'Equipe' }
const nada = { situacao: '', classe: '', categoria: '', bancoId: '', contatoId: '', centro: '' }

export function Situacao({ id }) {
  return <span className="em-sit" data-sit={id}>{situacoes[id]}</span>
}

// Aba do Excel com os lançamentos. A coluna de total diz se a linha já conta em outra, para ninguém somar duas vezes.
export function abaDe(linhas, empresa, itens, nome = 'Lançamentos') {
  const contato = id => empresa.contatos.find(c => c.id === id)?.nome, banco = id => itens.find(i => i.id === id)?.nome
  return { nome, colunas: [['Data', 'data', 12], ['Descrição', 'texto', 34], ['Tipo', 'texto', 18], ['Situação', 'texto', 13], ['Entrada', 'dinheiro', 15], ['Saída', 'dinheiro', 15], ['Conta no total', 'texto', 14],
    ['Categoria', 'texto', 20], ['Cliente ou fornecedor', 'texto', 24], ['Conta', 'texto', 18], ['Parcela', 'texto', 9], ['Custo', 'texto', 10], ['Centro de custo', 'texto', 18]],
    linhas: linhas.map(l => [l.data, l.nome, classes[l.classe], situacoes[l.situacao], l.sentido === 'saida' ? null : l.valor, l.sentido === 'entrada' ? null : l.valor, l.soma ? 'Sim' : 'Não',
      l.categoria, contato(l.contatoId), banco(l.bancoId), l.parcelas > 1 ? l.numero + '/' + l.parcelas : '', { fixo: 'Fixo', variavel: 'Variável' }[l.natureza], l.centro]) }
}

export function Lancamentos({ linhas, titulo, detalhe, arquivo, empresa, itens, dinheiro, abrir, setJanela, desfazer, navegar }) {
  const [busca, setBusca] = useState('')
  const [f, setF] = useState(nada)
  const [limite, setLimite] = useState(15)
  const contato = id => empresa.contatos.find(c => c.id === id)?.nome
  const banco = id => itens.find(i => i.id === id)?.nome
  const vistas = linhas.filter(l => Object.entries(f).every(([k, v]) => !v || l[k] === v || k === 'bancoId' && l.destinoId === v)
    && normalizar([l.nome, contato(l.contatoId), l.categoria].join(' ')).includes(normalizar(busca)))
  const t = totais(vistas)
  const usados = Object.values(f).filter(Boolean).length
  const opcoes = (k, nome) => [...new Set(linhas.map(l => l[k]).filter(Boolean))].map(v => [v, nome ? nome(v) : v]).filter(([, n]) => n).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
  const filtro = (k, rotulo, lista) => lista.length > 0 && <label key={k}>{rotulo}<select value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })}>
    <option value="">Todos</option>{lista.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>

  function acao(l) {
    if (l.situacao === 'desconhecido') return ['Já paguei', () => setJanela({ tipo: 'folha', item: l.pessoa, mes: l.data.slice(0, 7) })]
    if (l.classe === 'cartao') return ['Ver cartão', () => navegar('cartoes')]
    if (l.classe === 'pagar' && l.situacao !== 'quitado') return l.proxima && ['Paguei', () => abrir({ acao: 'pagar', item: l.item })]
    if (l.classe === 'receber' && l.situacao !== 'quitado') return ['Recebi', () => setJanela({ tipo: 'baixa', item: l.venda })]
    // Só a última baixa pode ser desfeita, para as parcelas continuarem em ordem.
    if (l.classe === 'pagar' && l.numero === l.item.pagas && ultimoPagamento(l.item, itens)) return ['Desfazer', () => abrir({ acao: 'estornar', item: l.item })]
    if (l.classe === 'receber') return ['Desfazer', () => desfazer(l.id, 'Recebimento desfeito.')]
  }
  function editar(l) {
    if (l.venda) return l.situacao !== 'quitado' && (() => setJanela({ tipo: 'receber', item: empresa.receber.find(r => r.id === l.id) }))
    return l.item && !l.item.origem && !['cartao', 'transferencia'].includes(l.classe) && (() => abrir({ item: l.item }))
  }
  function exportar() {
    baixarPlanilha([abaDe(vistas, empresa, itens), { nome: 'Resumo', colunas: [['Total', 'texto', 24], ['Valor', 'dinheiro', 18]], linhas: [['Entrou', t.entrou], ['Saiu', t.saiu], ['Ainda deve entrar', t.receber], ['Ainda deve sair', t.pagar]] }], arquivo)
  }

  return <Bloco titulo={titulo} detalhe={detalhe} acao={vistas.length > 0 && <button type="button" className="fin-link" onClick={exportar}>Exportar Excel</button>}>
    <div className="em-filtro">
      <input type="search" placeholder="Buscar nome, contato ou categoria" aria-label="Buscar lançamento" value={busca} onChange={e => setBusca(e.target.value)} />
      <details><summary aria-label={'Filtros' + (usados ? ', ' + usados + ' em uso' : '')}><PiFunnel aria-hidden="true" />Filtros{usados > 0 && ' (' + usados + ')'}</summary><div>
        {filtro('situacao', 'Situação', opcoes('situacao', v => situacoes[v]))}
        {filtro('classe', 'Tipo', opcoes('classe', v => classes[v]))}
        {filtro('categoria', 'Categoria', opcoes('categoria'))}
        {filtro('bancoId', 'Conta', opcoes('bancoId', banco))}
        {filtro('contatoId', 'Cliente ou fornecedor', opcoes('contatoId', contato))}
        {filtro('centro', 'Centro de custo', opcoes('centro'))}
        {usados > 0 && <button type="button" className="fin-link" onClick={() => setF(nada)}>Limpar filtros</button>}
      </div></details>
    </div>
    {vistas.length > 0 && <dl className="em-tres em-quatro">
      {[['Entrou', t.entrou], ['Saiu', t.saiu], ['Deve entrar', t.receber], ['Deve sair', t.pagar]].map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{dinheiro(v)}</dd></div>)}
    </dl>}
    {!vistas.length && <Vazio>{linhas.length ? 'Nada com esses filtros.' : 'Nenhum lançamento neste período.'}</Vazio>}
    {vistas.slice(0, limite).map(l => {
      const [texto, fazer] = acao(l) || []
      const abrirEdicao = editar(l)
      const anexos = (l.item || l.venda)?.anexos?.length
      return <div className="em-linha em-lanc" key={l.chave}>
        <IconeRegistro item={l.item ? { ...l.item, categoria: l.categoria } : { tipo: l.sentido, nome: l.nome, categoria: l.categoria }} />
        <span>{abrirEdicao ? <button type="button" className="em-nome" aria-label={'Editar ' + l.nome} onClick={abrirEdicao}><b>{l.nome}</b></button> : <b>{l.nome}</b>}
          <small>{[curta(l.data), l.parcelas > 1 && 'parcela ' + l.numero + '/' + l.parcelas, l.categoria, contato(l.contatoId), l.bancoId && banco(l.bancoId) + (l.destinoId ? ' para ' + (banco(l.destinoId) || 'outra conta') : ''), l.centro, l.total && 'falta de ' + dinheiro(l.total)].filter(Boolean).join(' · ')}
            {anexos > 0 && <> · <PiPaperclip aria-hidden="true" />{anexos}<span className="em-so-leitor"> anexos</span></>}</small>
          <Situacao id={l.situacao} /></span>
        <strong>{{ entrada: '+ ', saida: '− ', entre: '' }[l.sentido]}{dinheiro(l.valor)}</strong>
        {texto ? <button type="button" className="fin-link" aria-label={texto + ': ' + l.nome} onClick={fazer}>{texto === 'Desfazer' && <PiArrowUUpLeft aria-hidden="true" />}{texto}</button> : <i />}
      </div>
    })}
    {vistas.length > limite && <button type="button" className="fin-link" onClick={() => setLimite(limite + 30)}>Mostrar mais ({vistas.length - limite})</button>}
  </Bloco>
}
