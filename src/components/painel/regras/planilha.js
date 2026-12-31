/* oxlint-disable no-control-regex */
// Gera um arquivo Excel (.xlsx) sem biblioteca. Dinheiro vai como número com duas casas, data como data e texto sempre como texto.
const escapar = t => String(t ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const letra = n => (n >= 26 ? letra(Math.floor(n / 26) - 1) : '') + String.fromCharCode(65 + n % 26)
const reais = c => { const d = Math.abs(c).toString().padStart(3, '0'); return (c < 0 ? '-' : '') + d.slice(0, -2) + '.' + d.slice(-2) }
const serial = data => Math.round((Date.UTC(...data.split('-').map((v, i) => i === 1 ? v - 1 : Number(v))) - Date.UTC(1899, 11, 30)) / 86400000)

const tabela = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0 })
const crc = bytes => { let c = 0xffffffff; for (const b of bytes) c = tabela[(c ^ b) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0 }

function zip(arquivos) {
  const partes = [], indice = []
  let posicao = 0
  const bloco = campos => { const v = new DataView(new ArrayBuffer(campos.reduce((s, c) => s + c[0], 0))); let p = 0; for (const [t, n] of campos) { if (t === 2) v.setUint16(p, n, true); else v.setUint32(p, n, true); p += t } return new Uint8Array(v.buffer) }
  for (const [nome, texto] of arquivos) {
    const n = new TextEncoder().encode(nome), dados = new TextEncoder().encode(texto)
    const comum = [[2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21], [4, crc(dados)], [4, dados.length], [4, dados.length], [2, n.length], [2, 0]]
    const cabeca = bloco([[4, 0x04034b50], ...comum])
    partes.push(cabeca, n, dados)
    indice.push(bloco([[4, 0x02014b50], [2, 20], ...comum, [2, 0], [2, 0], [2, 0], [4, 0], [4, posicao]]), n)
    posicao += cabeca.length + n.length + dados.length
  }
  const tamanho = indice.reduce((s, p) => s + p.length, 0)
  const tudo = [...partes, ...indice, bloco([[4, 0x06054b50], [2, 0], [2, 0], [2, arquivos.length], [2, arquivos.length], [4, tamanho], [4, posicao], [2, 0]])]
  const saida = new Uint8Array(tudo.reduce((s, p) => s + p.length, 0))
  let p = 0
  for (const parte of tudo) { saida.set(parte, p); p += parte.length }
  return saida
}

function folha({ colunas, linhas }) {
  const celula = (v, tipo, ref) => {
    if (v == null || v === '') return ''
    if (tipo === 'dinheiro') return `<c r="${ref}" s="2"><v>${reais(v)}</v></c>`
    if (tipo === 'data') return `<c r="${ref}" s="3"><v>${serial(v)}</v></c>`
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapar(v)}</t></is></c>`
  }
  const corpo = linhas.map((l, n) => `<row r="${n + 2}">${l.map((v, c) => celula(v, colunas[c][1], letra(c) + (n + 2))).join('')}</row>`).join('')
  const topo = colunas.map(([nome], c) => `<c r="${letra(c)}1" s="1" t="inlineStr"><is><t>${escapar(nome)}</t></is></c>`).join('')
  const fim = letra(colunas.length - 1) + (linhas.length + 1)
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${colunas.map(([, , largura = 16], c) => `<col min="${c + 1}" max="${c + 1}" width="${largura}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${topo}</row>${corpo}</sheetData><autoFilter ref="A1:${fim}"/></worksheet>`
}

// Cada aba: { nome, colunas: [[título, 'texto' | 'dinheiro' | 'data', largura]], linhas: [[...]] }
export function gerarPlanilha(abas) {
  const tipo = 'application/vnd.openxmlformats-officedocument.spreadsheetml.'
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const inicio = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  return zip([
    ['[Content_Types].xml', `${inicio}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${tipo}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${tipo}styles+xml"/>${abas.map((_, n) => `<Override PartName="/xl/worksheets/sheet${n + 1}.xml" ContentType="${tipo}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${inicio}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${inicio}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rel}"><sheets>${abas.map((a, n) => `<sheet name="${escapar(a.nome.replace(/[[\]*?/\\:]/g, ' ').slice(0, 31))}" sheetId="${n + 1}" r:id="rId${n + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${inicio}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${abas.map((_, n) => `<Relationship Id="rId${n + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${n + 1}.xml"/>`).join('')}<Relationship Id="rId${abas.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${inicio}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF006B42"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="4" applyNumberFormat="1"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs></styleSheet>`],
    ...abas.map((a, n) => [`xl/worksheets/sheet${n + 1}.xml`, folha(a)]),
  ])
}

export function baixar(conteudo, nome, type) {
  const url = URL.createObjectURL(new Blob([conteudo], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const baixarPlanilha = (abas, nome) => baixar(gerarPlanilha(abas), nome + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
