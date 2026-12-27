import { useState } from 'react'
import { PiAddressBookFill, PiArrowUUpLeft, PiEnvelopeSimple, PiPencilSimple, PiPhone, PiPlus, PiTruckFill } from 'react-icons/pi'
import { IconeRegistro, Selo } from '../Icones'
import { Resumo } from '../Resumo'
import { curta } from '../regras/dados'
import { normalizar } from '../regras/extrato'
import { aPagar, aReceber, porContato } from '../regras/empresa'
import { plural } from '../regras/texto'
import { Bloco, Topo, Vazio } from './Pecas'

const textos = {
  clientes: { tipo: 'cliente', titulo: 'Clientes', novo: 'Novo cliente', icone: PiAddressBookFill, tom: 'verde', aberto: 'A receber', total: 'Já comprou', lista: 'Vendas a receber', lancar: 'Venda a receber',
    vazio: 'Cadastre quem compra de você para ver quanto cada um já comprou e o que ainda falta receber.', semAberto: 'Nenhuma venda a receber.' },
  fornecedores: { tipo: 'fornecedor', titulo: 'Fornecedores', novo: 'Novo fornecedor', icone: PiTruckFill, tom: 'ambar', aberto: 'A pagar', total: 'Já pago', lista: 'Contas da empresa a pagar', lancar: 'Conta a pagar',
    vazio: 'Cadastre de quem você compra para ver quanto já pagou e o que ainda vence.', semAberto: 'Nenhuma conta da empresa em aberto.' },
}

export function Contatos({ area, empresa, itens, hoje, oculto, setOculto, dinheiro, abrir, registrar, setJanela, desfazer }) {
  const t = textos[area]
  const deCliente = area === 'clientes'
  const [busca, setBusca] = useState('')
  const lista = empresa.contatos.filter(c => c.tipo === t.tipo)
  const vistos = lista.filter(c => normalizar(c.nome).includes(normalizar(busca))).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const fichas = porContato(empresa, itens, hoje)
  const vendas = aReceber(empresa, itens, hoje)
  const abertos = deCliente ? vendas.filter(r => !r.recebida) : aPagar(itens, hoje)
  const total = l => l.reduce((s, i) => s + i.valor, 0)
  const atrasados = abertos.filter(a => a.atrasada)
  const lancar = contatoId => deCliente ? setJanela({ tipo: 'receber', contatoId }) : registrar('conta', { contatoId })
  return <>
    <Topo titulo={t.titulo} acao={[t.novo, <PiPlus key="i" />, () => setJanela({ tipo: t.tipo })]} {...{ oculto, setOculto }} />
    {(lista.length > 0 || abertos.length > 0) && <Resumo dados={[[t.aberto, dinheiro(total(abertos))], ['Em atraso', dinheiro(total(atrasados)), atrasados.length > 0 && 'atraso'], ['Cadastrados', String(lista.length)]]} />}
    <EmAberto {...{ area, empresa, itens, hoje, dinheiro, abrir, registrar, setJanela, desfazer }} />
    {!lista.length && <div className="fin-card fin-comeco"><h2>Nenhum {t.tipo} ainda</h2><Vazio>{t.vazio}</Vazio>
      <button type="button" className="fin-btn" onClick={() => setJanela({ tipo: t.tipo })}><PiPlus />{t.novo}</button></div>}
    {lista.length > 6 && <div className="ft-tools em-busca"><input type="search" placeholder={'Buscar ' + t.tipo} aria-label={'Buscar ' + t.tipo} value={busca} onChange={e => setBusca(e.target.value)} /></div>}
    {lista.length > 0 && !vistos.length && <Vazio>Nenhum {t.tipo} com esse nome.</Vazio>}
    <div className="rg-grade">{vistos.map(c => {
      const f = fichas.get(c.id)
      return <article className="fin-card rg-card" key={c.id} data-tom={f.atrasado ? 'atraso' : f.aberto ? 'perto' : 'longe'}>
        <div className="rg-topo"><Selo icone={t.icone} tom={t.tom} /><div><h2>{c.nome}</h2><small>{c.nota || (f.ultima ? 'Último em ' + curta(f.ultima) : 'Sem movimento ainda')}</small></div>
          <div className="fin-acoes"><button type="button" aria-label={'Editar ' + c.nome} onClick={() => setJanela({ tipo: t.tipo, item: c })}><PiPencilSimple /></button></div></div>
        <div className="rg-valor"><div><small>{t.total}</small><strong>{dinheiro(f.total)}</strong></div>
          <span className="rg-prazo">{f.atrasado ? dinheiro(f.atrasado) + ' em atraso' : f.aberto ? t.aberto + ' ' + dinheiro(f.aberto) : f.vezes ? plural(f.vezes, 'movimento', 'movimentos') : 'Nada em aberto'}</span></div>
        <div className="rg-botoes"><button type="button" className="rg-acao" onClick={() => lancar(c.id)}><PiPlus />{t.lancar}</button></div>
        {(c.telefone || c.email) && <div className="em-falar">
          {c.telefone && <a href={'tel:' + c.telefone.replace(/[^\d+]/g, '')}><PiPhone aria-hidden="true" />{c.telefone}</a>}
          {c.email && <a href={'mailto:' + c.email}><PiEnvelopeSimple aria-hidden="true" />{c.email}</a>}</div>}
      </article>
    })}</div>
  </>
}

export function EmAberto({ area, empresa, itens, hoje, dinheiro, abrir, registrar, setJanela, desfazer }) {
  const t = textos[area]
  const deCliente = area === 'clientes'
  const porId = new Map(itens.map(i => [i.id, i]))
  const vendas = aReceber(empresa, itens, hoje)
  const abertos = deCliente ? vendas.filter(r => !r.recebida) : aPagar(itens, hoje)
  const recebidas = deCliente ? vendas.filter(r => r.recebida).reverse().slice(0, 5) : []
  const contato = id => empresa.contatos.find(c => c.id === id)?.nome
  const lancar = () => deCliente ? setJanela({ tipo: 'receber' }) : registrar('conta')
  return (
    <Bloco titulo={t.lista} acao={<button type="button" className="fin-link" onClick={() => lancar()}><PiPlus />Adicionar</button>}>
      {!abertos.length && <Vazio>{t.semAberto}</Vazio>}
      {abertos.map(a => {
        const item = deCliente ? { ...a, tipo: 'entrada', categoria: 'Vendas' } : porId.get(a.id)
        return <div className="em-linha" key={a.id}>
          <IconeRegistro item={item} />
          <span><b>{a.nome}</b><small data-atraso={a.atrasada || undefined}>{[contato(item.contatoId), (a.atrasada ? 'em atraso, ' : 'até ') + curta(a.data), a.parcelas > 1 && 'parcela ' + a.numero + '/' + a.parcelas].filter(Boolean).join(' · ')}</small></span>
          <strong>{dinheiro(a.valor)}</strong>
          <span className="em-botoes">
            {deCliente && <button type="button" className="fin-link" aria-label={'Editar ' + a.nome} onClick={() => setJanela({ tipo: 'receber', item: empresa.receber.find(r => r.id === a.id) })}><PiPencilSimple /></button>}
            {!item.cartaoId && <button type="button" className="fin-link" aria-label={(deCliente ? 'Anotar recebimento de ' : 'Anotar pagamento de ') + a.nome}
              onClick={() => deCliente ? setJanela({ tipo: 'baixa', item: a }) : abrir({ acao: 'pagar', item })}>{deCliente ? 'Recebi' : 'Paguei'}</button>}
          </span>
        </div>
      })}
      {recebidas.length > 0 && <details className="em-tabela"><summary>Recebidas há pouco</summary>
        {recebidas.map(r => <div className="em-linha" key={r.id}><IconeRegistro item={{ ...r, tipo: 'entrada', categoria: 'Vendas' }} /><span><b>{r.nome}</b><small>{contato(r.contatoId) || 'Sem cliente'}</small></span><strong>{dinheiro(r.valor)}</strong>
          <button type="button" className="fin-link" aria-label={'Desfazer recebimento de ' + r.nome} onClick={() => desfazer(r.id, 'Recebimento desfeito.')}><PiArrowUUpLeft />Desfazer</button></div>)}
      </details>}
    </Bloco>
  )
}
