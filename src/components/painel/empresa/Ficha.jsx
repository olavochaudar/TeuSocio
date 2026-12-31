// Ficha de um cliente ou fornecedor: como falar, o que está em aberto e todo o histórico.
import { useEffect, useRef, useState } from 'react'
import { PiCaretLeft, PiEnvelopeSimple, PiPencilSimple, PiPhone, PiPlus, PiWhatsappLogo } from 'react-icons/pi'
import { IconeRegistro } from '../Icones'
import { Resumo } from '../Resumo'
import { curta } from '../regras/dados'
import { normalizar } from '../regras/extrato'
import { historicoDe, linkWhatsApp, porMes } from '../regras/contatos'
import { Mes, plural } from '../regras/texto'
import { EmAberto } from './EmAberto'
import { Bloco, Vazio } from './Pecas'

const PASSO = 20

export function Ficha({ contato, ficha, textos, voltar, lancar, ...tela }) {
  const { area, empresa, itens, hoje, dinheiro, abrir, setJanela, navegar } = tela
  const titulo = useRef(null)
  const [busca, setBusca] = useState('')
  const [limite, setLimite] = useState(PASSO)
  useEffect(() => { window.scrollTo(0, 0); titulo.current?.focus({ preventScroll: true }) }, [contato.id])
  const h = historicoDe(contato, empresa, itens, hoje)
  const deCliente = area === 'clientes'
  const achados = h.feitos.filter(i => normalizar(i.nome + ' ' + i.categoria).includes(normalizar(busca)))
  const zap = linkWhatsApp(contato.telefone)
  const dados = [
    contato.falar && ['Falar com', contato.falar],
    contato.oferece && ['Fornece', contato.oferece],
    contato.prazo > 0 && ['Prazo combinado', plural(contato.prazo, 'dia', 'dias')],
    h.primeira && ['Primeiro registro', curta(h.primeira)],
    h.ultima && [deCliente ? 'Último recebimento' : 'Último pagamento', curta(h.ultima)],
    h.vezes > 0 && ['Últimos 12 meses', dinheiro(h.ano)],
    h.vezes > 0 && [deCliente ? 'Média por recebimento' : 'Média por pagamento', dinheiro(h.media)],
    h.quitados > 0 && [deCliente ? 'Pagou no prazo' : 'Você pagou no prazo', h.noPrazo + ' de ' + h.quitados],
    contato.nota && ['Anotação', contato.nota],
  ].filter(Boolean)
  // Registro de cartão ou transferência se altera na carteira, como no resto do painel.
  const abrirItem = i => i.cartaoId ? navegar('cartoes') : abrir({ item: i })
  return <>
    <button type="button" className="fin-link em-voltar" onClick={voltar}><PiCaretLeft aria-hidden="true" />{textos.titulo}</button>
    <div className="fin-row fin-top"><div><h1 ref={titulo} tabIndex={-1}>{contato.nome}</h1>{contato.arquivado && <small>Arquivado</small>}</div>
      <button type="button" className="fin-btn" aria-label={textos.lancar} onClick={() => lancar(contato.id)}><PiPlus /><span>{textos.lancar}</span></button></div>
    <Resumo dados={[[textos.total, dinheiro(ficha.total)], [textos.aberto, dinheiro(ficha.aberto)], ficha.atrasado > 0 && ['Em atraso', dinheiro(ficha.atrasado), 'atraso']]} />
    <div className="em-contatar">
      {zap && <a className="fin-link" href={zap} target="_blank" rel="noopener noreferrer"><PiWhatsappLogo aria-hidden="true" />WhatsApp</a>}
      {contato.telefone && <a className="fin-link" href={'tel:' + contato.telefone.replace(/[^\d+]/g, '')}><PiPhone aria-hidden="true" />{contato.telefone}</a>}
      {contato.email && <a className="fin-link" href={'mailto:' + contato.email}><PiEnvelopeSimple aria-hidden="true" />{contato.email}</a>}
      <button type="button" className="fin-link" onClick={() => setJanela({ tipo: contato.tipo, item: contato })}><PiPencilSimple aria-hidden="true" />Editar cadastro</button>
    </div>
    <div className="em-duas">
      <EmAberto {...tela} contatoId={contato.id} />
      <Bloco titulo="Detalhes">{dados.length ? <dl className="em-dados">{dados.map(([nome, valor]) => <div key={nome}><dt>{nome}</dt><dd>{valor}</dd></div>)}</dl>
        : <Vazio>Edite o cadastro para guardar com quem falar e o prazo combinado.</Vazio>}</Bloco>
    </div>
    <Bloco titulo="Histórico" detalhe={h.feitos.length > 0 && plural(h.feitos.length, 'registro', 'registros')}>
      {h.feitos.length > 6 && <div className="ft-tools em-busca"><input type="search" placeholder="Buscar no histórico" aria-label="Buscar no histórico" value={busca} onChange={e => { setBusca(e.target.value); setLimite(PASSO) }} /></div>}
      {!achados.length && <Vazio>{busca ? 'Nada encontrado no histórico.' : deCliente ? 'As vendas recebidas deste cliente aparecem aqui.' : 'Os pagamentos a este fornecedor aparecem aqui.'}</Vazio>}
      {porMes(achados.slice(0, limite)).map(([mes, lista]) => <section className="em-mes" key={mes}><h3>{Mes(mes)} de {mes.slice(0, 4)}</h3>
        {lista.map(i => <button type="button" className="em-linha" key={i.id} onClick={() => abrirItem(i)}>
          <IconeRegistro item={i} /><span><b>{i.nome}</b><small>{[curta(i.data), i.categoria, i.parcial && 'parte do valor'].filter(Boolean).join(' · ')}</small></span><strong>{i.tipo === 'entrada' ? '+ ' : '− '}{dinheiro(i.valor)}</strong></button>)}</section>)}
      {achados.length > limite && <button type="button" className="fin-link" onClick={() => setLimite(limite + PASSO)}>Ver mais</button>}
    </Bloco>
  </>
}
