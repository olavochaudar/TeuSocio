// De onde vêm e para onde vão os dados de um produto. Esta versão usa só o navegador (demonstração).
import { carregarAntigo, exemplos } from './dados.js'
import { novos, separar } from './produtos.js'

export function fonteLocal(usuario, produto, memoria = localStorage, comExemplos = false) {
  const chave = 'teusocio:' + produto.id + ':v3:' + usuario.id
  try {
    let original = memoria.getItem(chave)
    let dados
    if (original) {
      dados = JSON.parse(original)
      if (!Array.isArray(dados.itens) || !dados.perfil || !Array.isArray(dados.modulos)) throw Error()
    } else {
      // O registro antigo continua guardado como cópia de segurança.
      const antigo = carregarAntigo(usuario, memoria)
      dados = antigo ? separar(antigo, produto) : novos(usuario, produto, comExemplos ? exemplos().filter(i => i.area === produto.area) : [])
    }
    return {
      dados, lugar: 'neste navegador',
      // Relê o que está guardado agora: outra aba pode ter anotado a baixa.
      async conferir(origem) {
        return (JSON.parse(memoria.getItem(chave) || original || '{"itens":[]}').itens).filter(i => i.origem === origem)
      },
      gravar(novosDados) {
        try {
          if (memoria.getItem(chave) !== original) return 'Os dados mudaram em outra aba. Recarregue a página antes de salvar.'
          const texto = JSON.stringify(novosDados)
          memoria.setItem(chave, texto)
          original = texto
          return ''
        } catch {
          return 'Não foi possível salvar. Verifique o espaço disponível no navegador.'
        }
      },
    }
  } catch {
    return { erro: true }
  }
}
