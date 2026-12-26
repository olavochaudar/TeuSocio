import { PiBusFill, PiForkKnifeFill, PiGasPumpFill, PiMinus, PiPlus, PiShoppingCartFill, PiTaxiFill } from 'react-icons/pi'
import { Opcoes } from './Campos'
import { Marca } from './Marca'
import { servicos } from './regras/servicos'

const lugares = { mercado: PiShoppingCartFill, comida: PiForkKnifeFill, taxi: PiTaxiFill, onibus: PiBusFill, combustivel: PiGasPumpFill, outro: PiPlus, sem: PiMinus }

const tons = { mercado: 'ambar', comida: 'ambar', taxi: 'azul', onibus: 'azul', combustivel: 'ambar' }

export function IconeServico({ id }) {
  const Icone = lugares[id]
  return Icone ? <span className="selo" data-tom={tons[id]} aria-hidden="true"><Icone /></span> : <Marca id={id} />
}

export function EscolhaServico({ categoria, valor, mudar, app, mudarApp }) {
  return <>
    <Opcoes legenda={categoria === 'Transporte' ? 'Como você foi? (opcional)' : 'Onde você comprou? (opcional)'} nome="servico" modo="grade" valor={valor} mudar={mudar}
      opcoes={[...servicos[categoria], ['sem', 'Não informar']].map(([id, texto]) => [id, texto, <IconeServico key={id} id={id} />])} />
    {valor === 'outro' && <label>Nome do app<input name="app" required maxLength={30} value={app} onChange={e => mudarApp(e.target.value)} placeholder="Ex. App do bairro" autoComplete="off" /></label>}
  </>
}
