import { Fragment, useEffect } from 'react'
import { PiArrowLeftBold, PiDownloadSimpleBold, PiPrinterBold } from 'react-icons/pi'
import { EscolhaCookies } from './AvisoCookies'
import { campos, ehProvisoria, faltando, provisoria } from './campos'
import { aberturaDe, emTexto, lerSecoes, partes } from './leitura'
import { LinksLegais } from './Links'
import { documentos } from './textos'
import './PaginaLegal.css'

function baixar(conteudo, nome) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/plain;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: nome }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Frase({ texto }) {
  return partes(texto).map((p, i) => {
    if (p.tipo === 'negrito') return <strong key={i}>{p.texto}</strong>
    if (p.tipo === 'pendente') return <mark key={i}>{p.texto}</mark>
    if (p.tipo === 'link') return <a key={i} href={p.href} {...(p.href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}>{p.texto}</a>
    return <Fragment key={i}>{p.texto}</Fragment>
  })
}

function Bloco({ bloco }) {
  if (bloco.tipo === 'subtitulo') return <h3 id={bloco.id} tabIndex={-1}>{bloco.texto}</h3>
  if (bloco.tipo === 'lista') return <ul>{bloco.linhas.map((l, i) => <li key={i}><Frase texto={l} /></li>)}</ul>
  if (bloco.tipo === 'tabela') {
    const [titulos, ...linhas] = bloco.linhas
    // Os papéis explícitos mantêm a tabela para o leitor de tela quando ela vira cartões no celular.
    return <table role="table">
      <thead role="rowgroup"><tr role="row">{titulos.map(t => <th key={t} role="columnheader" scope="col">{t}</th>)}</tr></thead>
      <tbody role="rowgroup">{linhas.map((l, i) => <tr key={i} role="row">{l.map((c, n) => <td key={n} role="cell"><span className="legal-rotulo" aria-hidden="true">{titulos[n]}</span><span><Frase texto={c} /></span></td>)}</tr>)}</tbody>
    </table>
  }
  return <p><Frase texto={bloco.texto} /></p>
}

function Pendencias() {
  const lista = faltando()
  return <aside className="legal-pendencias" aria-label="Aviso interno">
    <strong>Prévia interna: só aparece neste computador</strong>
    {lista.length > 0
      ? <><p>O site mostra a versão provisória até estes {lista.length} itens serem preenchidos:</p><ul>{lista.map(id => <li key={id}>{campos[id].rotulo}</li>)}</ul></>
      : <p>Tudo preenchido. As páginas entram na próxima publicação do site.</p>}
  </aside>
}

export function PaginaLegal({ rota }) {
  const doc = documentos.find(d => d.rota === rota)
  const secoes = lerSecoes(doc.texto)

  useEffect(() => {
    document.title = doc.titulo + ' | Teu Sócio'
    // A página chega depois do endereço, então o salto para a seção é feito aqui.
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
  }, [doc])

  const sumario = <ol>{secoes.map(s => <li key={s.id}><a href={'#' + s.id}>{s.titulo.replace(/^\d+\.\s*/, '')}</a></li>)}</ol>
  return <div className="legal">
    <a className="legal-pular" href="#conteudo">Ir para o texto</a>
    <header className="legal-topo">
      <a href="/" className="legal-voltar"><PiArrowLeftBold aria-hidden="true" /> Início</a>
      <img src="/img/logoteusocio.webp" alt="Teu Sócio" width="3256" height="920" />
    </header>
    <main id="conteudo" tabIndex={-1}>
      {import.meta.env.DEV && <Pendencias />}
      <div className="legal-titulo">
        <h1>{doc.titulo}</h1>
        {ehProvisoria()
          ? <><p className="legal-versao">Versão provisória de {provisoria.data}</p><p className="legal-provisoria">{provisoria.aviso}</p></>
          : <p className="legal-versao">Versão {doc.versao}. Vigência a partir de <Frase texto="{{dataVigencia}}" />.</p>}
        <p className="legal-abertura"><Frase texto={aberturaDe(doc)} /></p>
        {doc.atalhos && <ul className="legal-atalhos">{doc.atalhos.map(([nome, href]) => <li key={href}><a href={href}>{nome}</a></li>)}</ul>}
        <div className="legal-acoes">
          <button type="button" onClick={() => window.print()}><PiPrinterBold aria-hidden="true" /> Imprimir ou salvar em PDF</button>
          <button type="button" onClick={() => baixar(emTexto(doc), 'teu-socio-' + rota.slice(1) + (ehProvisoria() ? '-provisoria' : '-v' + doc.versao) + '.txt')}><PiDownloadSimpleBold aria-hidden="true" /> Baixar cópia</button>
        </div>
      </div>
      <div className="legal-corpo">
        <nav className="legal-sumario" aria-label="Sumário">
          <h2>Nesta página</h2>
          {sumario}
        </nav>
        <article>{secoes.map(s => <section key={s.id} aria-labelledby={s.id}>
          <h2 id={s.id} tabIndex={-1}>{s.titulo}</h2>
          {s.blocos.map((b, i) => <Bloco key={i} bloco={b} />)}
        </section>)}{rota === '/cookies' && <EscolhaCookies />}</article>
      </div>
    </main>
    <footer className="legal-rodape"><LinksLegais atual={rota} /></footer>
  </div>
}
