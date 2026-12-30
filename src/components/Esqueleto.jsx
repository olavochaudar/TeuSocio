// Desenho da tela enquanto ela carrega: os blocos ficam no lugar do que vai aparecer.
import './Esqueleto.css'

const vezes = (n, fazer) => Array.from({ length: n }, (_, i) => fazer(i))

// O painel: menu, título, card principal e listas.
export function EsqueletoPainel({ children = 'Abrindo seu painel…' }) {
  return <main className="sk sk-painel" role="status">
    <span className="sk-texto">{children}</span>
    <div className="sk-menu" aria-hidden="true">
      <div className="sk-marca"><img src="/img/logoteusocio.webp" alt="" width="720" height="203" /></div>
      <i className="sk-perguntar" />
      {vezes(9, i => <div className="sk-item" key={i}><i /><i /></div>)}
    </div>
    <div className="sk-conteudo" aria-hidden="true">
      <i className="sk-titulo" />
      <div className="sk-principal"><i /><i /><div><i /><i /><i /></div></div>
      <div className="sk-grade">{vezes(2, n => <div className="sk-card" key={n}><i className="sk-sub" />
        {vezes(4, i => <div className="sk-linha" key={i}><i /><span><i /><i /></span><i /></div>)}</div>)}</div>
    </div>
    <div className="sk-dock" aria-hidden="true">{vezes(4, i => <i key={i} />)}</div>
  </main>
}

// Entrada, cadastro e senha: fundo verde e a folha branca do formulário.
export function EsqueletoEntrada({ children = 'Carregando…' }) {
  return <main className="sk sk-entrada" role="status">
    <span className="sk-texto">{children}</span>
    <img src="/img/logoteusocio.webp" alt="" width="720" height="203" />
    <div className="sk-folha" aria-hidden="true"><i className="sk-titulo" />{vezes(4, i => <i className="sk-campo" key={i} />)}</div>
  </main>
}

// Um card dentro de uma tela já aberta.
export function EsqueletoCard({ children = 'Carregando…' }) {
  return <div className="sk sk-card sk-solto" role="status"><span className="sk-texto">{children}</span>
    <i className="sk-sub" />{vezes(3, i => <div className="sk-linha" key={i} aria-hidden="true"><i /><span><i /><i /></span><i /></div>)}</div>
}
