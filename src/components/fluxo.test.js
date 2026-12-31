// Todos os dados deste arquivo são SINTÉTICOS.
import test from 'node:test'
import assert from 'node:assert/strict'
import { calcular, ultimoPagamento } from './painel/regras/motor.js'
import { aReceber, vazia } from './painel/regras/empresa.js'
import { diario, eventos, lancamentos, mensal, projetar, saldoEm, somarDias, totais } from './painel/regras/fluxo.js'
import { competencia, dre } from './painel/regras/dre.js'
import { analisar, comparar, orcado, simular } from './painel/regras/inteligencia.js'
import { casar, importar } from './painel/regras/conciliacao.js'
import { gerarPlanilha } from './painel/regras/planilha.js'
import { lerBaixa } from './painel/regras/baixa.js'
import { recusar } from './painel/regras/anexos.js'
import { sugerirNaEmpresa } from './painel/regras/extrato.js'

const hoje = '2026-12-10'
const reg = (id, tipo, valor, data, extra = {}) => ({ id, tipo, valor, data, nome: id, area: 'negocio', categoria: 'Outros', pagas: 0, parcelas: 1, ...extra })
const venda = (id, valor, data, extra = {}) => ({ id, nome: id, valor, data, contatoId: null, ...extra })
const emp = (extra = {}) => ({ ...vazia, equipe: [], contatos: [], receber: [], ...extra })
const banco = reg('bb', 'banco', 100000, '2026-01-01')

test('pagamento parcial abate a parcela sem encerrar a conta', () => {
  const itens = [reg('luz', 'conta', 10001, '2026-12-20'), reg('p1', 'saida', 3333, '2026-12-05', { origem: 'luz', parcial: true, parcela: 1 })]
  const [p] = calcular(itens, '2026-12', hoje).agenda
  assert.equal(p.valor, 6668)
  assert.equal(p.total, 10001)
  assert.equal(ultimoPagamento(itens[0], itens).id, 'p1')
})

test('parcial de uma parcela não abate a seguinte', () => {
  const itens = [reg('d', 'divida', 30000, '2026-11-20', { parcelas: 3, pagas: 1 }), reg('a', 'saida', 4000, '2026-11-10', { origem: 'd', parcial: true, parcela: 1 }), reg('b', 'saida', 6000, '2026-11-20', { origem: 'd', parcela: 1 })]
  assert.deepEqual(calcular(itens, '2026-12', hoje).agenda.map(p => p.valor), [10000, 10000])
})

test('recebimento parcial diminui o que falta e a baixa final encerra', () => {
  const e = emp({ receber: [venda('v', 10000, '2026-12-01')] })
  const parte = reg('r1', 'entrada', 4000, '2026-12-02', { origem: 'v', parcial: true })
  const [a] = aReceber(e, [parte], hoje)
  assert.deepEqual([a.valor, a.total, a.recebido, a.recebida, a.atrasada], [6000, 10000, 4000, false, true])
  const [b] = aReceber(e, [parte, reg('r2', 'entrada', 6000, '2026-12-03', { origem: 'v' })], hoje)
  assert.equal(b.recebida, true)
  assert.equal(b.valor, 10000)
})

test('saldo: transferência interna não muda o total e movimento futuro não conta', () => {
  const itens = [banco, reg('cx', 'banco', 0, '2026-01-01'), reg('t', 'transferencia', 30000, '2026-12-01', { bancoId: 'bb', destinoId: 'cx' }),
    reg('e', 'entrada', 5000, '2026-12-02', { bancoId: 'bb' }), reg('f', 'entrada', 9999, '2026-12-30', { bancoId: 'bb' })]
  assert.equal(saldoEm(emp(), itens, hoje), 105000)
})

test('sem banco nem dinheiro em caixa o saldo é desconhecido', () => {
  const p = projetar(emp(), [reg('c', 'conta', 100, '2026-12-12')], hoje, 7)
  assert.equal(p.saldo, null)
  assert.equal(p.conhecido, false)
  assert.equal(p.falta, null)
  assert.equal(p.final, -100)
})

test('dinheiro em caixa só soma movimentos sem conta a partir da data informada', () => {
  const e = emp({ gaveta: { valor: 20000, data: '2026-12-05' } })
  assert.equal(saldoEm(e, [reg('a', 'saida', 1000, '2026-12-01'), reg('b', 'saida', 1500, '2026-12-06')], hoje), 18500)
})

test('projeção: cada valor entra uma vez, atraso sai hoje e venda atrasada fica fora', () => {
  const e = emp({ receber: [venda('v1', 50000, '2026-12-15'), venda('v2', 7000, '2026-12-01')] })
  const itens = [banco, reg('atr', 'conta', 20000, '2026-12-01'), reg('fut', 'conta', 200000, '2026-12-14'),
    reg('paga', 'conta', 9000, '2026-12-12', { pagas: 1 }), reg('pg', 'saida', 9000, '2026-12-09', { origem: 'paga', bancoId: 'bb' })]
  const p = projetar(e, itens, hoje, 30)
  assert.equal(p.saldo, 91000)
  assert.equal(p.sair, 220000)
  assert.equal(p.entrar, 50000)
  assert.equal(p.final, 91000 - 220000 + 50000)
  assert.equal(p.falta.data, '2026-12-14')
  assert.equal(p.pontos[0].saldo, 71000)
  assert.deepEqual(p.fora.map(f => f.id), ['v2'])
  for (const dias of [7, 30, 90]) assert.equal(projetar(e, itens, hoje, dias).pontos.length, dias + 1)
})

test('regra fixa mensal entra na projeção sem repetir a conta já criada', () => {
  const fixo = { id: 'fx', tipo: 'conta', nome: 'Aluguel', valor: 1000, area: 'negocio', categoria: 'Aluguel', dia: 15, proxima: '2026-12-15' }
  const criada = reg('fx:2026-12-15', 'conta', 1000, '2026-12-15')
  assert.equal(eventos(emp(), [criada], hoje, '2027-01-20', [fixo]).lista.length, 2)
  assert.equal(eventos(emp(), [], hoje, '2027-01-20', [{ ...fixo, area: 'pessoal' }]).lista.length, 0)
})

test('salário vencido sem anotação fica a confirmar, fora da conta', () => {
  const e = emp({ equipe: [{ id: 'ana', nome: 'Ana', salario: 200000, vinculo: 'prestador', dia: 5, inicio: '2026-01-01' }] })
  const r = eventos(e, [], hoje, '2027-01-31')
  assert.deepEqual(r.aConfirmar.map(f => f.data), ['2026-12-05'])
  assert.deepEqual(r.lista.map(f => [f.data, f.valor]), [['2027-01-05', 200000]])
  assert.equal(lancamentos(e, [], hoje)[0].situacao, 'desconhecido')
})

test('mês dia a dia fecha: inicial + entradas − saídas = final, e bate com a projeção', () => {
  const e = emp({ receber: [venda('v', 333, '2026-12-28')] })
  const itens = [banco, reg('a', 'entrada', 1001, '2026-12-02', { bancoId: 'bb' }), reg('b', 'saida', 500, '2026-11-02', { bancoId: 'bb' }), reg('c', 'conta', 777, '2026-12-20'), reg('n', 'conta', 50, '2027-01-04')]
  const d = diario(e, itens, '2026-12', hoje)
  assert.equal(d.inicial, 99500)
  assert.equal(d.final, d.inicial + d.realizado.entra + d.previsto.entra - d.realizado.sai - d.previsto.sai)
  assert.equal(d.final, projetar(e, itens, hoje, 21).final)
  assert.equal(diario(e, itens, '2027-01', hoje).inicial, d.final)
  const [nov, dez] = mensal(e, itens, '2026-12', hoje, 2)
  assert.equal(nov.final, dez.inicial)
})

test('lista única: quitado não soma, porque o pagamento já aparece como realizado', () => {
  const e = emp({ receber: [venda('v', 5000, '2026-12-01')] })
  const itens = [reg('c', 'conta', 2000, '2026-12-01', { pagas: 1 }), reg('p', 'saida', 2000, '2026-12-01', { origem: 'c' }), reg('r', 'entrada', 5000, '2026-12-02', { origem: 'v' }), reg('t', 'transferencia', 99, '2026-12-03')]
  assert.deepEqual(totais(lancamentos(e, itens, hoje)), { entrou: 5000, saiu: 2000, receber: 0, pagar: 0 })
})

test('fatura do cartão: compra na competência, pagamento no caixa', () => {
  const itens = [reg('compra', 'divida', 30000, '2026-12-05', { parcelas: 3, pagas: 1, cartaoId: 'k', categoria: 'Marketing' }), reg('pg', 'saida', 10000, '2026-12-08', { origem: 'compra', parcela: 1, categoria: 'Marketing' })]
  const fatos = competencia(emp(), itens)
  assert.equal(fatos.length, 1)
  assert.equal(fatos[0].valor, 30000)
  assert.equal(totais(lancamentos(emp(), itens, hoje)).saiu, 10000)
})

test('DRE: venda por competência, juros separados e empréstimo fora do lucro', () => {
  const e = emp({ receber: [venda('v', 100000, '2027-01-10', { competencia: '2026-12' })] })
  const itens = [reg('forn', 'conta', 30000, '2026-12-03', { categoria: 'Fornecedores', pagas: 1 }), reg('pf', 'saida', 31000, '2026-12-09', { origem: 'forn', juros: 1000, categoria: 'Fornecedores' }),
    reg('al', 'saida', 20000, '2026-12-05', { categoria: 'Aluguel' }), reg('emp', 'entrada', 500000, '2026-12-05', { categoria: 'Empréstimos' })]
  const d = dre(e, itens, '2026-12')
  assert.deepEqual([d.receita, d.contribuicao, d.financeiro, d.resultado], [100000, 70000, -1000, 49000])
  assert.equal(d.equilibrio, Math.ceil(20000 * 100000 / 70000))
  assert.equal(dre(emp(), [], '2026-12').margem, null)
})

test('central: aviso de falta de caixa traz a conta que fecha', () => {
  const itens = [banco, reg('c', 'conta', 150000, '2026-12-20')]
  const a = analisar(emp(), itens, hoje).find(x => x.id === 'falta')
  const [saldo, entra, sai, fim] = a.calculo.map(l => l[1])
  assert.equal(saldo + entra + sai, fim)
  assert.equal(fim, -50000)
  assert.equal(a.registros[0].id, 'c')
  assert.equal(analisar(emp(), [], hoje)[0].id, 'saldo')
})

test('central: inadimplência usa só o que venceu', () => {
  const e = emp({ receber: [venda('a', 3000, '2026-12-01'), venda('b', 1000, '2026-11-20'), venda('c', 9999, '2026-12-30')] })
  const a = analisar(e, [reg('rb', 'entrada', 1000, '2026-11-20', { origem: 'b' })], hoje).find(x => x.id === 'inadimplencia')
  assert.deepEqual(a.calculo.map(l => l[1]), [4000, 1000, 3000])
})

test('orçamento soma o que saiu e o que ainda vence no mês', () => {
  const [o] = orcado([reg('l', 'limite', 10000, '2026-12-01', { categoria: 'Marketing' }), reg('s', 'saida', 4000, '2026-12-02', { categoria: 'Marketing' }), reg('c', 'conta', 5000, '2026-12-20', { categoria: 'Marketing' })], '2026-12', hoje)
  assert.deepEqual([o.gasto, o.aberto, o.total], [4000, 5000, 9000])
})

test('comparação do mês em andamento vai até o mesmo dia', () => {
  const c = comparar([reg('a', 'saida', 100, '2026-11-05'), reg('b', 'saida', 900, '2026-11-25'), reg('c', 'saida', 150, '2026-12-05')], '2026-12', hoje)
  assert.deepEqual([c.linhas[1].antes, c.linhas[1].agora], [100, 150])
})

test('cenário não altera os registros nem a projeção original', () => {
  const e = emp({ receber: [venda('v', 10001, '2026-12-30')] })
  const itens = [banco, reg('c', 'conta', 10001, '2026-12-20', { categoria: 'Marketing' })]
  const p = projetar(e, itens, hoje, 30), copia = structuredClone(p)
  const s = simular(p, { categoria: 'Marketing', corte: 10, antecipar: ['v'], taxa: 5 })
  assert.deepEqual(p, copia)
  assert.deepEqual([s.cortado, s.custo, s.pontos[0].entra], [1000, 500, 9501])
  assert.equal(s.final, p.final + 1000 - 500)
})

test('conciliação dá baixa na conta certa e não repete lançamento manual', () => {
  const e = emp({ receber: [venda('v', 8000, '2026-12-08')] })
  const itens = [reg('luz', 'conta', 5000, '2026-12-08'), reg('manual', 'saida', 700, '2026-12-07')]
  const linha = (id, tipo, valor) => ({ id, tipo, valor, nome: id, data: '2026-12-08', categoria: 'Outros', area: 'negocio', bancoId: 'bb', incluir: true })
  const lote = casar([linha('x1', 'saida', 5000), linha('x2', 'saida', 5000), linha('x3', 'entrada', 8000), linha('x4', 'saida', 700)], e, itens, hoje)
  assert.equal(lote[0].par.id, 'luz')
  assert.equal(lote[1].par, undefined)
  assert.equal(lote[2].par.id, 'v')
  assert.equal(lote[3].incluir, false)
  const novos = importar(lote, itens)
  assert.equal(novos.length, 5)
  assert.equal(novos.find(i => i.id === 'luz').pagas, 1)
  assert.equal(aReceber(e, novos, hoje)[0].recebida, true)
  assert.equal(calcular(novos, '2026-12', hoje).agenda.length, 0)
})

test('Excel: zip válido, centavos exatos e texto nunca vira fórmula', () => {
  const b = Buffer.from(gerarPlanilha([{ nome: 'Caixa', colunas: [['Nome', 'texto'], ['Valor', 'dinheiro'], ['Data', 'data']], linhas: [['=1+1 & <b>', -5, '2026-12-10'], ['b', 123456789, '2026-01-01']] }]))
  assert.equal(b.readUInt32LE(0), 0x04034b50)
  const texto = b.toString('utf8')
  assert.match(texto, /=1\+1 &amp; &lt;b&gt;/)
  assert.match(texto, /<v>-0\.05<\/v>/)
  assert.match(texto, /<v>1234567\.89<\/v>/)
  assert.match(texto, /<v>46366<\/v>/)
  assert.doesNotMatch(texto, /<f>/)
})

test('anexo: só PDF ou imagem, até 5 MB', () => {
  assert.equal(recusar({ type: 'application/pdf', size: 10 }, 0), '')
  assert.ok(recusar({ type: 'image/svg+xml', size: 10 }, 0))
  assert.ok(recusar({ type: 'application/pdf', size: 6e6 }, 0))
})

test('categorias da empresa e soma de dias na virada do ano', () => {
  assert.equal(sugerirNaEmpresa('Aluguel da loja'), 'Aluguel')
  assert.equal(sugerirNaEmpresa('Conta de luz'), 'Água, luz e internet')
  assert.equal(somarDias('2026-12-31', 1), '2027-01-01')
})

test('valor da baixa: inteiro, parcial, desconto e juros', () => {
  assert.deepEqual(lerBaixa('100,00', 10000), { valor: 10000 })
  assert.deepEqual(lerBaixa('40,00', 10000, 'aberto'), { valor: 4000, parcial: true })
  assert.deepEqual(lerBaixa('95,00', 10000, 'desconto'), { valor: 9500, desconto: 500 })
  assert.deepEqual(lerBaixa('102,50', 10000), { valor: 10250, juros: 250 })
  assert.ok(lerBaixa('0', 10000).erro)
  assert.ok(lerBaixa('40,00', 10000).erro)
})

test('desfazer retira primeiro a baixa mais recente e reabre só ela', () => {
  const conta = reg('c', 'conta', 1000, '2026-12-05', { pagas: 1 })
  const itens = [reg('p', 'saida', 400, '2026-12-08', { origem: 'c', parcial: true, parcela: 1 }), reg('f', 'saida', 600, '2026-12-06', { origem: 'c', parcela: 1 }), conta]
  assert.equal(ultimoPagamento(conta, itens).id, 'f')
})

test('aviso de folha: sem anotação o lucro avisa que está maior', () => {
  const e = emp({ equipe: [{ id: 'ana', nome: 'Ana', salario: 200000, vinculo: 'prestador', dia: 5, inicio: '2026-01-01' }] })
  assert.ok(dre(e, [], '2026-12').limites.some(l => l.includes('equipe')))
})
