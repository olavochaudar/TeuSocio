// Moldura das duas telas de código da entrada: título, uma linha, as caixas e o aviso contra golpe.
import { Inicio } from './Inicio'

export function TelaCodigo({ titulo = 'Digite o código', linha, children }) {
  return <Inicio>
    <section className="tela-codigo" aria-labelledby="titulo-codigo">
      <div className="codigo-manchas" aria-hidden="true"><i /><i /><i /></div>
      <h1 id="titulo-codigo">{titulo}</h1>
      <p>{linha}</p>
      {children}
      <p className="codigo-golpe">A gente nunca pede esse código por ligação ou mensagem.</p>
    </section>
  </Inicio>
}
