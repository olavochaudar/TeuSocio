import { Numero } from './Numero'

// Números da tela em uma linha, sem caixa: o primeiro é o principal.
export function Resumo({ dados }) {
  return <dl className="rs">{dados.filter(Boolean).map(([nome, valor, tom]) =>
    <div key={nome} data-tom={tom || undefined}><dt>{nome}</dt><dd><Numero>{valor}</Numero></dd></div>)}</dl>
}
