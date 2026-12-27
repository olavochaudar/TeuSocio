// A carteira: até três contas ou cartões saindo do bolso e o total na frente.
import { PiCaretRight, PiPlus } from 'react-icons/pi'
import { Marca } from './Marca'
import { Numero } from './Numero'
import { fundo } from './regras/cores'
import { marcaDoBanco } from './regras/marcas'

const A_VISTA = 3

export function Bolso({ itens, rotulo, valor, ver, detalhe, rodape, abrir, novo, textoNovo }) {
  return <section className="bo" aria-label={rotulo}>
    <div className="bo-cartoes">
      {itens.slice(0, A_VISTA).map(i => <button type="button" className="bo-cartao" key={i.id} style={fundo(i)} aria-label={'Abrir ' + i.nome} onClick={() => abrir(i.id)}>
        <b>{i.nome}</b><small>{detalhe(i)}</small><Marca id={marcaDoBanco(i)} />
      </button>)}
      {!itens.length && <button type="button" className="bo-cartao bo-novo" onClick={novo}><PiPlus aria-hidden="true" /><b>{textoNovo}</b></button>}
    </div>
    <div className="bo-frente">
      <span>{rotulo}</span>
      <strong><Numero>{valor}</Numero></strong>
      <div>
        {itens.length > 0 ? <button type="button" onClick={() => abrir(itens[0].id)}>{ver}<PiCaretRight aria-hidden="true" /></button> : <small>Nada cadastrado ainda</small>}
        {rodape && <small>{rodape}</small>}
      </div>
    </div>
  </section>
}
