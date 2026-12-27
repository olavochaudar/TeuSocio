import { useState } from 'react'
import { PiArrowDownLeft, PiArrowUpRight } from 'react-icons/pi'
import { Resumo } from '../Resumo'
import { aPagar, aReceber } from '../regras/empresa'
import { EmAberto } from './Contatos'
import { Topo } from './Pecas'

// Tudo o que a empresa tem para pagar e para receber, em um lugar só.
export function Compromissos(props) {
  const { empresa, itens, hoje, oculto, setOculto, dinheiro } = props
  const [lado, setLado] = useState('pagar')
  const pagar = aPagar(itens, hoje)
  const receber = aReceber(empresa, itens, hoje).filter(r => !r.recebida)
  const total = lista => lista.reduce((s, i) => s + i.valor, 0)
  const atraso = [...pagar, ...receber].filter(i => i.atrasada)
  return <>
    <Topo titulo="A pagar e a receber" {...{ oculto, setOculto }} />
    <Resumo dados={[['A pagar', dinheiro(total(pagar))], ['A receber', dinheiro(total(receber))], ['Em atraso', dinheiro(total(atraso)), atraso.length > 0 && 'atraso']]} />
    <nav className="fin-abas" aria-label="Contas da empresa">
      {[['pagar', 'A pagar', PiArrowUpRight], ['receber', 'A receber', PiArrowDownLeft]].map(([id, texto, Icone]) =>
        <button type="button" key={id} aria-current={lado === id ? 'page' : undefined} onClick={() => setLado(id)}><Icone aria-hidden="true" />{texto}</button>)}
    </nav>
    <EmAberto key={lado} {...props} area={lado === 'receber' ? 'clientes' : 'fornecedores'} />
  </>
}
