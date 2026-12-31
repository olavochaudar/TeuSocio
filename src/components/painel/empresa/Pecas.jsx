// Peças usadas em todas as telas da empresa.
import { PiEye, PiEyeSlash, PiInfo, PiWarningCircle } from 'react-icons/pi'
import { TrocaMes } from '../TrocaMes'


export function Topo({ titulo, acao, mes, setMes, hoje, oculto, setOculto }) {
  return <>
    <div className="fin-row fin-top"><div><h1>{titulo}</h1></div>
      {acao && <button type="button" className="fin-btn" aria-label={acao[0]} onClick={acao[2]}>{acao[1]}<span>{acao[0]}</span></button>}
    </div>
    {setOculto && <div className="fin-filtros">
      {setMes ? <TrocaMes {...{ mes, setMes, hoje }} /> : <span className="em-hoje">Situação de hoje</span>}
      <button type="button" className="fin-olho" aria-label={oculto ? 'Mostrar valores' : 'Ocultar valores'} onClick={() => setOculto(!oculto)}>
        {oculto ? <PiEyeSlash /> : <PiEye />}<span>{oculto ? 'Mostrar' : 'Ocultar'} valores</span></button>
    </div>}
  </>
}

export function Bloco({ titulo, detalhe, acao, children, className = '' }) {
  return <section className={'fin-card em-bloco ' + className}>
    {titulo && <div className="fin-row"><div><h2>{titulo}</h2>{detalhe && <small>{detalhe}</small>}</div>{acao}</div>}
    {children}
  </section>
}

export function Nota({ alerta, children }) {
  const Icone = alerta ? PiWarningCircle : PiInfo
  return <p className="em-nota" data-alerta={alerta || undefined}><Icone aria-hidden="true" /><span>{children}</span></p>
}

export const Vazio = ({ children }) => <p className="fin-vazio">{children}</p>
