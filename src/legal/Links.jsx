import { paginas } from './paginas'
import './Links.css'

// Em desenvolvimento os links aparecem sempre. No site, com os quatro documentos completos ou em versão provisória (vite.config.js).
export function LinksLegais({ novaAba = false, atual, frase }) {
  if (!__PAGINAS_LEGAIS__) return null
  return <nav className="links-legais" aria-label="Documentos legais">
    {frase && <p>{frase}</p>}
    {paginas.map(({ rota, curto }) => <a key={rota} href={rota} aria-current={rota === atual ? 'page' : undefined}
      {...(novaAba && { target: '_blank', rel: 'noopener', 'aria-label': curto + ' (abre em outra aba)' })}>{curto}</a>)}
  </nav>
}
