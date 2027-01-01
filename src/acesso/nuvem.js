// Dados de um produto guardados na conta (Supabase). O banco confere dono, produto e assinatura em cada linha.
import { comTarefas } from './recursos.js'
import { lerEmpresa, vazia } from '../components/painel/regras/empresa.js'
import { correioNuvem } from './correio.js'
import { CONFERIR } from './vigia.js'
import { novos } from '../components/painel/regras/produtos.js'

const LOTE = 1000
// Espera entre as tentativas quando a internet falha.
const ESPERAS = [1000, 3000, 8000]

export function paraLinha({ id, tipo, nome, valor, categoria, data, parcelas, pagas, area: _area, ...detalhes }) {
  // O banco só aceita valor a partir de zero. Uma conta que começou no vermelho leva o valor nos detalhes.
  if (tipo === 'banco' && valor < 0) { detalhes.negativo = -valor; valor = 0 }
  return { id, tipo, nome, valor_centavos: valor ?? null, categoria: categoria || 'Outros', data, parcelas: parcelas ?? 1, pagas: pagas ?? 0, detalhes }
}
export function paraItem(l, area) {
  const { negativo, ...detalhes } = l.detalhes
  return { ...detalhes, id: l.id, tipo: l.tipo, nome: l.nome, valor: l.tipo === 'banco' && negativo > 0 ? -negativo : l.valor_centavos, categoria: l.categoria, data: l.data, parcelas: l.parcelas, pagas: l.pagas, area }
}
const pessoa = ({ id, nome, cargo, salario, vinculo, dia, inicio, email, permissao }) => ({ id, nome, cargo, salario_centavos: salario, vinculo, dia, inicio, ...(comTarefas && { email: email || '', permissao: permissao || 'nenhuma' }) })
const tarefa = ({ id, pessoaId, titulo, detalhes, data, hora, prioridade, situacao, avisar }) => ({ id, funcionario_id: pessoaId || null, titulo, detalhes: detalhes || '', data, hora: hora || '', prioridade: prioridade || 'normal', situacao: situacao || 'a_fazer', avisar: avisar !== false })
const paraTarefa = ({ id, funcionario_id, titulo, detalhes, data, hora, prioridade, situacao, avisar }) => ({ id, pessoaId: funcionario_id, titulo, detalhes, data, hora, prioridade, situacao, avisar })
// A situação só vai quando o chefe mexeu nela, para não desfazer o que o funcionário marcou enquanto isso.
function compararTarefas(antes, depois) {
  const m = comparar(antes, depois, tarefa)
  return m && { ...m, gravar: m.gravar.map(({ situacao, ...t }) => {
    const velha = antes.find(i => i.id === t.id)
    return velha && (velha.situacao || 'a_fazer') === situacao ? t : { ...t, situacao }
  }) }
}
const venda = ({ id, nome, valor, data, contatoId }) => ({ id, nome, valor_centavos: valor, data, contato_id: contatoId || null })
// O que a tabela de vendas não tem (parcela, categoria, centro, mês, anexos) vai junto dos ajustes, por venda.
const extrasDaVenda = ['categoria', 'centro', 'competencia', 'serie', 'numero', 'parcelas', 'anexos']
function extras(receber) {
  const mapa = {}
  for (const r of receber) {
    const tem = extrasDaVenda.filter(k => r[k] != null)
    if (tem.length) mapa[r.id] = Object.fromEntries(tem.map(k => [k, r[k]]))
  }
  return Object.keys(mapa).length ? { vendas: mapa } : {}
}
const contato = ({ id, tipo, nome, telefone, email, nota }) => ({ id, tipo, nome, telefone, email, nota })
// O mesmo para clientes e fornecedores: com quem falar, o que fornece, prazo e arquivado.
const extrasDoContato = ['falar', 'oferece', 'prazo', 'arquivado']
function fichas(contatos = []) {
  const mapa = {}
  for (const c of contatos) {
    const tem = extrasDoContato.filter(k => c[k])
    if (tem.length) mapa[c.id] = Object.fromEntries(tem.map(k => [k, c[k]]))
  }
  return Object.keys(mapa).length ? { fichas: mapa } : {}
}

function comparar(antes, depois, linha) {
  const velhos = new Map(antes.map(i => [i.id, JSON.stringify(linha(i))]))
  const ids = new Set(depois.map(i => i.id))
  const gravar = depois.map(linha).filter(l => velhos.get(l.id) !== JSON.stringify(l))
  const apagar = antes.filter(i => !ids.has(i.id)).map(i => i.id)
  return gravar.length || apagar.length ? { gravar, apagar } : null
}
function ajustes({ itens: _itens, empresa, ...resto }) {
  if (!empresa) return resto
  const { equipe: _e, contatos, tarefas: _t, receber = [], ...imposto } = empresa
  return { ...resto, empresa: { ...imposto, ...extras(receber), ...fichas(contatos) } }
}

const objeto = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
// Junta os ajustes desta tela com os que outro aparelho gravou nesse meio tempo: só o que mudou aqui substitui o que está lá.
export function juntar(antes, minha, atual) {
  if (!objeto(minha) || !objeto(atual)) return minha
  const base = objeto(antes) ? antes : {}
  const r = { ...atual }
  for (const k of new Set([...Object.keys(base), ...Object.keys(minha)])) {
    if (igual(base[k], minha[k])) continue
    if (minha[k] === undefined) delete r[k]
    else r[k] = juntar(base[k], minha[k], atual[k])
  }
  return r
}

// Só o que mudou vai para o banco.
export function diferenca(antes, depois, produto) {
  const m = {}
  const por = (nome, valor) => { if (valor) m[nome] = valor }
  por('registros', comparar(antes.itens, depois.itens, paraLinha))
  if (produto.id === 'pj') {
    const [a, d] = [lerEmpresa(antes), lerEmpresa(depois)]
    por('equipe', comparar(a.equipe, d.equipe, pessoa))
    if (comTarefas) por('tarefas', compararTarefas(a.tarefas, d.tarefas))
    por('contatos', comparar(a.contatos, d.contatos, contato))
    por('receber', comparar(a.receber, d.receber, venda))
  }
  const [a, d] = [ajustes(antes), ajustes(depois)]
  if (JSON.stringify(a) !== JSON.stringify(d)) m.ajustes = d
  return Object.keys(m).length ? m : null
}

export async function fonteNuvem({ cliente, produto, ambiente, usuario, leitura, esperas = ESPERAS }) {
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
  const lerAjustes = () => cliente.from(produto.id + '_ajustes').select('dados').eq('ambiente_id', ambiente.id).then(({ data, error }) => { if (error) throw error; return data })
  // Enquanto a tabela de tarefas não existir no banco, a empresa abre sem elas.
  let temTarefas = pj && comTarefas
  const lerTarefas = () => tudo('pj_tarefas').catch(e => {
    if (!['PGRST205', '42P01'].includes(e?.code)) throw e
    temTarefas = false
    return []
  })
  const [registros, [guardado], equipe, contatos, receber, tarefas = []] = await Promise.all([
    tudo(produto.id + '_registros'),
    lerAjustes(),
    ...(pj ? [...['pj_funcionarios', 'pj_contatos', 'pj_a_receber'].map(tudo), ...(comTarefas ? [lerTarefas()] : [])] : []),
  ])
  const inicio = novos(usuario, produto)
  if (pj && !inicio.perfil.empresa) inicio.perfil.empresa = ambiente.nome
  const dados = { ...inicio, ...guardado?.dados, itens: registros.map(l => paraItem(l, produto.area)) }
  const { vendas = {}, fichas: detalhes = {}, ...guardada } = guardado?.dados?.empresa ?? {}
  if (pj) dados.empresa = {
    ...vazia, ...guardada,
    equipe: equipe.map(({ id, nome, cargo, salario_centavos, vinculo, dia, inicio, email, permissao }) => ({ id, nome, cargo, email: email || '', permissao, salario: salario_centavos, vinculo, dia, inicio })),
    tarefas: tarefas.map(paraTarefa),
    contatos: contatos.map(c => ({ ...contato(c), ...(Object.hasOwn(detalhes, c.id) && detalhes[c.id]) })),
    receber: receber.map(({ id, nome, valor_centavos, data, contato_id }) => ({ id, nome, valor: valor_centavos, data, contatoId: contato_id, ...(Object.hasOwn(vendas, id) && vendas[id]) })),
  }

  let atual = dados, fila = Promise.resolve(), pendentes = 0, falhou = '', avisar = () => {}
  // Regravar a mesma mudança não duplica nada: o banco grava por identificador. Por isso dá para tentar de novo.
  async function enviar(mudancas, antes) {
    for (let vez = 0; ; vez++) {
      try {
        const pedido = { ...mudancas }
        if (mudancas.ajustes) pedido.ajustes = juntar(antes, mudancas.ajustes, (await lerAjustes())[0]?.dados)
        const { error, status } = await cliente.rpc('salvar_' + produto.id, { p_ambiente: ambiente.id, p_mudancas: pedido })
        if (error) throw Object.assign(error, { status })
        return
      } catch (erro) {
        const passageiro = !erro?.code || erro.status >= 500 || erro.status === 429
        if (!passageiro || vez >= esperas.length) throw erro
        await new Promise(r => setTimeout(r, esperas[vez]))
      }
    }
  }
  const segurar = e => { if (pendentes) e.preventDefault() }
  return {
    dados, leitura, lugar: 'na sua conta',
    // Relê no banco as baixas de uma venda: outro aparelho pode ter anotado o recebimento.
    async conferir(origem) {
      await fila
      const { data, error } = await cliente.from(produto.id + '_registros').select('*').eq('ambiente_id', ambiente.id).eq('detalhes->>origem', origem)
      if (error) throw error
      return data.map(l => paraItem(l, produto.area))
    },
    ...(temTarefas && {
      correio: correioNuvem({ cliente, ambiente, funcoes: cliente.supabaseUrl, esperar: () => fila.then(() => !!falhou) }),
      // Relê as tarefas, sem atropelar uma gravação que começou no meio.
      async tarefasAgora() {
        await fila
        const antes = atual
        const novas = (await tudo('pj_tarefas')).map(paraTarefa)
        if (atual !== antes || falhou) return null
        atual = { ...atual, empresa: { ...atual.empresa, tarefas: novas } }
        return novas
      },
    }),
    aoFalhar(ouvinte) {
      avisar = ouvinte
      window.addEventListener('beforeunload', segurar)
      return () => { avisar = () => {}; window.removeEventListener('beforeunload', segurar) }
    },
    gravar(depois) {
      if (leitura) return 'Sua assinatura não está em dia. Você pode ver e exportar os dados, mas não alterar.'
      if (falhou) return falhou
      const mudancas = diferenca(atual, depois, produto)
      if (!temTarefas && mudancas?.tarefas) return 'As tarefas da equipe ainda não estão ligadas na sua conta. Nada foi alterado.'
      const antes = ajustes(atual)
      atual = depois
      if (!mudancas) return ''
      pendentes++
      fila = fila.then(async () => {
        if (falhou) return
        await enviar(mudancas, antes)
      }).catch(erro => {
        falhou = erro?.code === '42501' ? 'Sua assinatura não está em dia, e a última alteração não foi salva. Recarregue a página.'
          : 'A última alteração não foi salva na sua conta. Confira a internet e recarregue a página.'
        avisar(falhou)
        // A recusa pode ser porque este aparelho foi desconectado.
        if (erro?.code === '42501') window.dispatchEvent?.(new Event(CONFERIR))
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
export async function criarAmbiente(cliente, { modalidade, nome }) {
  const { error } = await cliente.from('ambientes').insert({ modalidade, nome })
  // Já existir não é problema: duas abas podem criar ao mesmo tempo.
  if (error && error.code !== '23505') throw error
}
export async function buscarPlanos(cliente, modalidade) {
  const { data, error } = await cliente.from('planos').select('codigo, nome, preco_centavos').eq('modalidade', modalidade).order('preco_centavos')
  if (error) throw error
  return data
}
