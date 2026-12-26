import { Numero } from './Numero'

// Número principal da tela, com os demais valores em uma linha abaixo dele.
export function Destaque({ rotulo, valor, dados = [], children }) {
  return <section className="dq">
    <span>{rotulo}</span>
    <strong><Numero>{valor}</Numero></strong>
    {children}
    {dados.length > 0 && <dl>{dados.map(([nome, n]) => <div key={nome}><dt>{nome}</dt><dd>{n}</dd></div>)}</dl>}
  </section>
}
