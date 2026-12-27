// Dados de um produto guardados na conta (Supabase). O banco confere dono, produto e assinatura em cada linha.
import { lerEmpresa, vazia } from '../components/painel/regras/empresa.js'
import { novos } from '../components/painel/regras/produtos.js'

const LOTE = 1000

export function paraLinha({ id, tipo, nome, valor, categoria, data, parcelas, pagas, area: _area, ...detalhes }) {
  return { id, tipo, nome, valor_centavos: valor ?? null, categoria: categoria || 'Outros', data, parcelas: parcelas ?? 1, pagas: pagas ?? 0, detalhes }
}
export function paraItem(l, area) {
  return { ...l.detalhes, id: l.id, tipo: l.tipo, nome: l.nome, valor: l.valor_centavos, categoria: l.categoria, data: l.data, parcelas: l.parcelas, pagas: l.pagas, area }
}
const pessoa = ({ id, nome, cargo, salario, vinculo, dia, inicio }) => ({ id, nome, cargo, salario_centavos: salario, vinculo, dia, inicio })
const venda = ({ id, nome, valor, data, contatoId }) => ({ id, nome, valor_centavos: valor, data, contato_id: contatoId || null })
const contato = ({ id, tipo, nome, telefone, email, nota }) => ({ id, tipo, nome, telefone, email, nota })

function comparar(antes, depois, linha) {
  const velhos = new Map(antes.map(i => [i.id, JSON.stringify(linha(i))]))
  const ids = new Set(depois.map(i => i.id))
  const gravar = depois.map(linha).filter(l => velhos.get(l.id) !== JSON.stringify(l))
  const apagar = antes.filter(i => !ids.has(i.id)).map(i => i.id)
  return gravar.length || apagar.length ? { gravar, apagar } : null
}
function ajustes({ itens: _itens, empresa, ...resto }) {
  if (!empresa) return resto
  const { equipe: _e, contatos: _c, receber: _r, ...imposto } = empresa
  return { ...resto, empresa: imposto }
}

// Só o que mudou vai para o banco.
export function diferenca(antes, depois, produto) {
  const m = {}
  const por = (nome, valor) => { if (valor) m[nome] = valor }
  por('registros', comparar(antes.itens, depois.itens, paraLinha))
  if (produto.id === 'pj') {
    const [a, d] = [lerEmpresa(antes), lerEmpresa(depois)]
    por('equipe', comparar(a.equipe, d.equipe, pessoa))
    por('contatos', comparar(a.contatos, d.contatos, contato))
    por('receber', comparar(a.receber, d.receber, venda))
  }
  const [a, d] = [ajustes(antes), ajustes(depois)]
  if (JSON.stringify(a) !== JSON.stringify(d)) m.ajustes = d
  return Object.keys(m).length ? m : null
}

export async function fonteNuvem({ cliente, produto, ambiente, usuario, leitura }) {
  async function tudo(tabela) {
    const linhas = []
    for (let de = 0; ; de += LOTE) {
      const { data, error } = await cliente.from(tabela).select('*').eq('ambiente_id', ambiente.id).order('id').range(de, de + LOTE - 1)
      if (error) throw error
      linhas.push(...data)
      if (data.length < LOTE) return linhas
    }
  }
  const pj = produto.id === 'pj'
  const [registros, [guardado], equipe, contatos, receber] = await Promise.all([
    tudo(produto.id + '_registros'),
    cliente.from(produto.id + '_ajustes').select('dados').eq('ambiente_id', ambiente.id).then(({ data, error }) => { if (error) throw error; return data }),
    ...(pj ? ['pj_funcionarios', 'pj_contatos', 'pj_a_receber'].map(tudo) : []),
  ])
  const inicio = novos(usuario, produto)
  if (pj && !inicio.perfil.empresa) inicio.perfil.empresa = ambiente.nome
  const dados = { ...inicio, ...guardado?.dados, itens: registros.map(l => paraItem(l, produto.area)) }
  if (pj) dados.empresa = {
    ...vazia, ...guardado?.dados?.empresa,
    equipe: equipe.map(({ id, nome, cargo, salario_centavos, vinculo, dia, inicio }) => ({ id, nome, cargo, salario: salario_centavos, vinculo, dia, inicio })),
    contatos: contatos.map(contato),
    receber: receber.map(({ id, nome, valor_centavos, data, contato_id }) => ({ id, nome, valor: valor_centavos, data, contatoId: contato_id })),
  }

  let atual = dados, fila = Promise.resolve(), pendentes = 0, falhou = '', avisar = () => {}
  const segurar = e => { if (pendentes) e.preventDefault() }
  return {
    dados, leitura, lugar: 'na sua conta',
    aoFalhar(ouvinte) {
      avisar = ouvinte
      window.addEventListener('beforeunload', segurar)
      return () => { avisar = () => {}; window.removeEventListener('beforeunload', segurar) }
    },
    gravar(depois) {
      if (leitura) return 'Sua assinatura não está em dia. Você pode ver e exportar os dados, mas não alterar.'
      if (falhou) return falhou
      const mudancas = diferenca(atual, depois, produto)
      atual = depois
      if (!mudancas) return ''
      pendentes++
      fila = fila.then(async () => {
        if (falhou) return
        const { error } = await cliente.rpc('salvar_' + produto.id, { p_ambiente: ambiente.id, p_mudancas: mudancas })
        if (error) throw error
      }).catch(erro => {
        falhou = erro?.code === '42501' ? 'Sua assinatura não está em dia, e a última alteração não foi salva. Recarregue a página.'
          : 'A última alteração não foi salva na sua conta. Confira a internet e recarregue a página.'
        avisar(falhou)
      }).finally(() => { pendentes-- })
      return ''
    },
  }
}

// Ambientes da pessoa conectada, com a assinatura de cada um.
export async function buscarAmbientes(cliente) {
  const { data, error } = await cliente.from('ambientes').select('id, modalidade, nome, assinaturas(plano, situacao, valida_ate)')
  if (error) throw error
  return data.map(({ assinaturas, ...a }) => ({ ...a, assinatura: Array.isArray(assinaturas) ? assinaturas[0] : assinaturas }))
}
export async function criarAmbiente(cliente, { modalidade, nome, documento }) {
  const { error } = await cliente.from('ambientes').insert({ modalidade, nome, documento: documento || null })
  // Já existir não é problema: duas abas podem criar ao mesmo tempo.
  if (error && error.code !== '23505') throw error
}
export async function buscarPlanos(cliente, modalidade) {
  const { data, error } = await cliente.from('planos').select('codigo, nome, preco_centavos').eq('modalidade', modalidade).order('preco_centavos')
  if (error) throw error
  return data
}
