import { useMemo, useState } from 'react'
import { PiArrowDownLeft, PiArrowUpRight, PiListMagnifyingGlass } from 'react-icons/pi'
import { Resumo } from '../Resumo'
import { aPagar, aReceber } from '../regras/empresa'
import { EmAberto } from './EmAberto'
import { Lancamentos } from './Lancamentos'
import { lancamentos } from '../regras/fluxo'
import { Topo } from './Pecas'

// Tudo o que a empresa tem para pagar e para receber, em um lugar só.
export function Compromissos(props) {
  const { empresa, itens, hoje, oculto, setOculto, dinheiro } = props
  const [lado, setLado] = useState('pagar')
  const pagar = aPagar(itens, hoje)
  const receber = aReceber(empresa, itens, hoje).filter(r => !r.recebida)
  // Primeiro o que está em aberto, do vencimento mais antigo ao mais distante; depois o que já foi quitado.
  const todas = useMemo(() => {
    const lista = lancamentos(empresa, itens, hoje).filter(l => ['pagar', 'receber', 'cartao', 'equipe'].includes(l.classe))
    return [...lista.filter(l => l.situacao !== 'quitado').reverse(), ...lista.filter(l => l.situacao === 'quitado')]
  }, [empresa, itens, hoje])
  const total = lista => lista.reduce((s, i) => s + i.valor, 0)
  const atraso = [...pagar, ...receber].filter(i => i.atrasada)
  return <>
    <Topo titulo="A pagar e a receber" {...{ oculto, setOculto }} />
    <Resumo dados={[['A pagar', dinheiro(total(pagar))], ['A receber', dinheiro(total(receber))], ['Em atraso', dinheiro(total(atraso)), atraso.length > 0 && 'atraso']]} />
    <nav className="fin-abas" aria-label="Contas da empresa">
      {[['pagar', 'A pagar', PiArrowUpRight], ['receber', 'A receber', PiArrowDownLeft], ['todas', 'Todas', PiListMagnifyingGlass]].map(([id, texto, Icone]) =>
        <button type="button" key={id} aria-current={lado === id ? 'page' : undefined} onClick={() => setLado(id)}><Icone aria-hidden="true" />{texto}</button>)}
    </nav>
    {lado === 'todas' ? <Lancamentos {...props} linhas={todas} titulo="Contas e vendas" detalhe="Com as parcelas futuras e o que já foi quitado" arquivo={'contas-' + hoje} />
      : <EmAberto key={lado} {...props} area={lado === 'receber' ? 'clientes' : 'fornecedores'} />}
  </>
}
