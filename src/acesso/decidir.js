// Decide qual tela mostrar a quem entrou. É só navegação: quem libera leitura e gravação é o banco (RLS).
export function situacaoDe(ambiente, agora = new Date()) {
  const s = ambiente?.assinatura
  if (!ambiente) return 'sem-ambiente'
  if (!s?.valida_ate) return 'sem-plano'
  return ['teste', 'ativa'].includes(s.situacao) && new Date(s.valida_ate) > agora ? 'liberado' : 'leitura'
}

const pedidos = { '/pf': 'pf', '/login': 'pf', '/criar-conta': 'pf', '/pj': 'pj', '/login-pj': 'pj', '/criar-conta-pj': 'pj' }
export const produtoDoEndereco = pagina => pedidos[pagina] || null

// `lembrado` vem do cadastro ou do último botão usado. Serve só para abrir a tela certa.
export function decidir({ ambientes, pagina, lembrado, agora }) {
  const de = id => ambientes.find(a => a.modalidade === id)
  const pedido = produtoDoEndereco(pagina)
  let produto = pedido
  if (!produto) {
    if (ambientes.length > 1) return { tela: 'escolher' }
    produto = ambientes[0]?.modalidade || (['pf', 'pj'].includes(lembrado) ? lembrado : null)
    if (!produto) return { tela: 'escolher' }
  }
  const situacao = situacaoDe(de(produto), agora)
  const outro = de(produto === 'pf' ? 'pj' : 'pf') ? (produto === 'pf' ? 'pj' : 'pf') : null
  return { tela: situacao === 'liberado' || situacao === 'leitura' ? 'painel' : situacao, produto, outro, leitura: situacao === 'leitura', ambiente: de(produto) }
}
