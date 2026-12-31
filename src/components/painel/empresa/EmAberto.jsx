// Vendas a receber ou contas a pagar em aberto, de todos ou de uma pessoa só.
import { PiArrowUUpLeft, PiCaretRight, PiPencilSimple, PiPlus } from 'react-icons/pi'
import { IconeRegistro } from '../Icones'
import { curta } from '../regras/dados'
import { aPagar, aReceber, deFornecedor } from '../regras/empresa'
import { Bloco, Vazio } from './Pecas'
import { textos } from './textosContatos'

export function EmAberto({ area, empresa, itens, hoje, dinheiro, abrir, registrar, setJanela, desfazer, navegar, contatoId, soFornecedores }) {
  const t = textos[area]
  const deCliente = area === 'clientes'
  const porId = new Map(itens.map(i => [i.id, i]))
  const vendas = aReceber(empresa, itens, hoje)
  // Na ficha, só o que é daquela pessoa.
  // Na tela de fornecedores, só o que é de algum deles: as outras contas da empresa ficam em "A pagar e a receber".
  const daFicha = lista => contatoId ? lista.filter(a => (deCliente ? a : porId.get(a.id)).contatoId === contatoId) : lista
  const todos = daFicha(deCliente ? vendas.filter(r => !r.recebida) : aPagar(itens, hoje))
  const abertos = soFornecedores ? deFornecedor(todos, empresa, itens) : todos
  const outras = todos.length - abertos.length
  const recebidas = deCliente ? daFicha(vendas.filter(r => r.recebida)).reverse().slice(0, 5) : []
  const contato = id => empresa.contatos.find(c => c.id === id)?.nome
  return (
    <Bloco titulo={contatoId ? 'Em aberto' : soFornecedores ? 'Contas de fornecedores' : t.lista} acao={!contatoId && <button type="button" className="fin-link" onClick={() => deCliente ? setJanela({ tipo: 'receber' }) : registrar('conta')}><PiPlus />Adicionar</button>}>
      {!abertos.length && <Vazio>{soFornecedores ? 'Nenhuma conta de fornecedor em aberto.' : t.semAberto}</Vazio>}
      {abertos.map(a => {
        const item = deCliente ? { ...a, tipo: 'entrada', categoria: 'Vendas' } : porId.get(a.id)
        return <div className="em-linha" key={a.id}>
          <IconeRegistro item={item} />
          <span><b>{a.nome}</b><small data-atraso={a.atrasada || undefined}>{[!contatoId && contato(item.contatoId), (a.atrasada ? 'em atraso, ' : 'até ') + curta(a.data), a.parcelas > 1 && 'parcela ' + a.numero + '/' + a.parcelas, a.total > a.valor && 'falta de ' + dinheiro(a.total)].filter(Boolean).join(' · ')}</small></span>
          <strong>{dinheiro(a.valor)}</strong>
          <span className="em-botoes">
            {deCliente && <button type="button" className="fin-link" aria-label={'Editar ' + a.nome} onClick={() => setJanela({ tipo: 'receber', item: empresa.receber.find(r => r.id === a.id) })}><PiPencilSimple /></button>}
            {!item.cartaoId && <button type="button" className="fin-link" aria-label={(deCliente ? 'Anotar recebimento de ' : 'Anotar pagamento de ') + a.nome}
              onClick={() => deCliente ? setJanela({ tipo: 'baixa', item: a }) : abrir({ acao: 'pagar', item })}>{deCliente ? 'Recebi' : 'Paguei'}</button>}
          </span>
        </div>
      })}
      {soFornecedores && <button type="button" className="fin-link em-outras" onClick={() => navegar('contas')}>{outras ? 'Ver ' + (outras === 1 ? 'a outra conta' : 'as outras ' + outras + ' contas') + ' da empresa' : 'Ver tudo a pagar e a receber'}<PiCaretRight aria-hidden="true" /></button>}
      {recebidas.length > 0 && <details className="em-tabela"><summary>Recebidas há pouco</summary>
        {recebidas.map(r => <div className="em-linha" key={r.id}><IconeRegistro item={{ ...r, tipo: 'entrada', categoria: 'Vendas' }} /><span><b>{r.nome}</b><small>{contatoId ? 'Venceu em ' + curta(r.data) : contato(r.contatoId) || 'Sem cliente'}</small></span><strong>{dinheiro(r.valor)}</strong>
          <button type="button" className="fin-link" aria-label={'Desfazer recebimento de ' + r.nome} onClick={() => desfazer(r.id, 'Recebimento desfeito.')}><PiArrowUUpLeft />Desfazer</button></div>)}
      </details>}
    </Bloco>
  )
}
