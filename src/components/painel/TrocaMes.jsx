import { PiCaretLeft, PiCaretRight } from 'react-icons/pi'
import { deslocar } from './regras/dados'

// Mês com setas. No celular o nome vem curto, para as setas nunca encostarem no texto.
export function TrocaMes({ mes, setMes, hoje }) {
  const data = new Date(mes + '-01T12:00')
  const maiuscula = t => t[0].toUpperCase() + t.slice(1)
  const longo = maiuscula(data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))
  const curto = maiuscula(data.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')) + ' ' + data.getFullYear()
  return <div className="fin-mes">
    <button type="button" aria-label="Mês anterior" onClick={() => setMes(deslocar(mes, -1))}><PiCaretLeft /></button>
    <button type="button" title="Voltar ao mês atual" aria-label={longo + ', voltar ao mês atual'} onClick={() => setMes(hoje.slice(0, 7))}><span>{longo}</span><span>{curto}</span></button>
    <button type="button" aria-label="Próximo mês" onClick={() => setMes(deslocar(mes, 1))}><PiCaretRight /></button>
  </div>
}
