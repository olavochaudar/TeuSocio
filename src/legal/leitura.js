// Transforma o texto de cada documento em partes que a tela desenha. Nada aqui vira código de página.
// Formato: "## título", "### subtítulo", "- item", "| a | b |", **negrito**, [texto](endereço) e {{campo}}.
import { campos, ehProvisoria, provisoria } from './campos.js'

const idDe = titulo => titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function lerSecoes(texto, lista = campos) {
  const secoes = []
  let grupo = null
  for (const bruta of texto.trim().split('\n')) {
    let linha = bruta.trim()
    if (!linha) { grupo = null; continue }
    // "{{?campo}} frase" entra com o campo preenchido; "{{!campo}} frase", com ele vazio.
    const condicao = linha.match(/^\{\{([?!])(\w+)\}\}\s*/)
    if (condicao) {
      if (!!lista[condicao[2]].valor.trim() !== (condicao[1] === '?')) continue
      linha = linha.slice(condicao[0].length)
    }
    if (linha.startsWith('## ')) {
      const titulo = linha.slice(3)
      secoes.push({ id: idDe(titulo), titulo, blocos: [] })
      grupo = null
      continue
    }
    const { blocos } = secoes.at(-1)
    const tipo = linha.startsWith('- ') ? 'lista' : linha.startsWith('| ') ? 'tabela' : null
    if (!tipo) {
      blocos.push(linha.startsWith('### ') ? { tipo: 'subtitulo', id: idDe(linha.slice(4)), texto: linha.slice(4) } : { tipo: 'texto', texto: linha })
      grupo = null
      continue
    }
    if (grupo?.tipo !== tipo) blocos.push(grupo = { tipo, linhas: [] })
    grupo.linhas.push(tipo === 'lista' ? linha.slice(2) : linha.slice(1, -1).split('|').map(c => c.trim()))
  }
  return secoes
}

// Pedaços de uma frase: texto, negrito, link ou campo.
export function partes(texto, lista = campos) {
  return texto.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|\{\{\w+\}\})/).filter(Boolean).map(p => {
    if (p.startsWith('**')) return { tipo: 'negrito', texto: p.slice(2, -2) }
    const link = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) return { tipo: 'link', texto: link[1], href: link[2] }
    const campo = p.match(/^\{\{(\w+)\}\}$/)
    if (!campo) return { tipo: 'texto', texto: p }
    const { rotulo, valor, provisorio } = lista[campo[1]]
    if (!valor.trim() && provisorio && ehProvisoria(lista)) return { tipo: 'texto', texto: provisorio }
    if (!valor.trim()) return { tipo: 'pendente', texto: 'A preencher: ' + rotulo }
    return /^[^\s@]+@[^\s@]+$/.test(valor) ? { tipo: 'link', texto: valor, href: 'mailto:' + valor } : { tipo: 'texto', texto: valor }
  })
}

export const aberturaDe = (doc, lista = campos) => ehProvisoria(lista) && doc.aberturaProvisoria || doc.abertura

// Cópia em texto simples, para a pessoa guardar.
export function emTexto(doc, lista = campos) {
  const liso = t => partes(t, lista).map(p => p.tipo === 'link' && /^http/.test(p.href) ? p.texto + ' (' + p.href + ')' : p.texto).join('')
  return [doc.titulo + ' do Teu Sócio', ...(ehProvisoria(lista) ? ['Versão provisória de ' + provisoria.data + '.', provisoria.aviso] : ['Versão ' + doc.versao + '. Vigência a partir de ' + liso('{{dataVigencia}}') + '.']), liso(aberturaDe(doc, lista)),
    ...lerSecoes(doc.texto, lista).flatMap(s => [s.titulo.toUpperCase(), ...s.blocos.map(b => b.linhas ? b.linhas.map(l => '- ' + (Array.isArray(l) ? l.map(liso).join(' | ') : liso(l))).join('\n') : liso(b.texto))])].join('\n\n') + '\n'
}
