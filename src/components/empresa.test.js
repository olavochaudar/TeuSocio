import test from 'node:test'
import assert from 'node:assert/strict'
import { anexos, calcularMei, calcularPresumido, calcularSimples, custoDe, inssEmpregado, meiLimite } from './painel/regras/impostos.js'
import { aReceber, comExemplo, criarGuia, historico, impostoDoMes, lerEmpresa, pagoNaFolha, porContato, previsao, resultado, semExemplo, vendas12 } from './painel/regras/empresa.js'

const somar = partes => partes.reduce((s, p) => s + p[1], 0)
const item = (id, tipo, valor, data, extra) => ({ id, tipo, nome: id, valor, data, area: 'negocio', categoria: tipo === 'entrada' ? 'Vendas' : 'Outros', parcelas: 1, pagas: 0, ...extra })

test('a partilha de todas as faixas do Simples fecha em 100%', () => {
  for (const [nome, faixas] of Object.entries(anexos)) {
    assert.equal(faixas.length, 6)
    faixas.forEach(([, , partes], i) => assert.ok(Math.abs(partes.reduce((s, p) => s + p, 0) - 100) < .011, nome + ' faixa ' + (i + 1)))
  }
})

test('o Simples muda de faixa sem dar salto na alíquota efetiva', () => {
  for (const atividade of ['comercio', 'industria', 'servicos', 'intelectual', 'obras']) {
    for (const teto of [18000000, 36000000, 72000000, 180000000]) {
      const antes = calcularSimples({ atividade, receita: 1000000, receita12: teto }).efetiva
      const depois = calcularSimples({ atividade, receita: 1000000, receita12: teto + 1 }).efetiva
      assert.ok(Math.abs(antes - depois) < .01, atividade + ' ' + teto)
    }
  }
})

test('calcula o DAS do comércio pela fórmula da lei', () => {
  // (300.000 x 7,3% - 5.940) / 300.000 = 5,32%
  const r = calcularSimples({ atividade: 'comercio', receita: 2500000, receita12: 30000000 })
  assert.equal(r.efetiva.toFixed(4), '5.3200')
  assert.equal(r.total, 133000)
  assert.equal(somar(r.partes), r.total)
  assert.equal(calcularSimples({ atividade: 'comercio', receita: 1000000, receita12: 0 }).total, 40000)
})

test('o fator R leva o serviço intelectual do Anexo V para o III', () => {
  const base = { atividade: 'intelectual', receita: 1500000, receita12: 18000000 }
  assert.equal(calcularSimples({ ...base, folha12: 5039999 }).anexo, 'V')
  assert.equal(calcularSimples({ ...base, folha12: 5040000 }).anexo, 'III')
})

test('o ISS dentro do Simples para em 5% e a soma continua igual', () => {
  for (const atividade of ['servicos', 'obras']) {
    const r = calcularSimples({ atividade, receita: 30000000, receita12: 360000000 })
    const iss = r.partes.find(p => p[0] === 'ISS')[1]
    assert.ok(Math.abs(iss - 1500000) <= 1)
    assert.equal(somar(r.partes), r.total)
  }
})

test('acima dos limites do Simples o cálculo avisa', () => {
  assert.equal(calcularSimples({ atividade: 'comercio', receita: 1, receita12: 360000001 }).foraDoDas, true)
  assert.equal(calcularSimples({ atividade: 'comercio', receita: 1, receita12: 480000000 }).fora, false)
  assert.equal(calcularSimples({ atividade: 'comercio', receita: 1, receita12: 480000001 }).fora, true)
})

test('o MEI de 2027 usa o mínimo novo e as parcelas fixas da lei', () => {
  assert.equal(calcularMei({ atividade: 'comercio', mes: '2027-01' }).total, 8915)
  assert.equal(calcularMei({ atividade: 'servicos', mes: '2027-01' }).total, 9315)
  assert.equal(calcularMei({ atividade: 'ambos', mes: '2027-01' }).total, 9415)
  assert.equal(calcularMei({ atividade: 'comercio', mes: '2026-12' }).total, 8205)
  assert.deepEqual([2026, 2027, 2028].map(meiLimite), [8100000, 11000000, 14000000])
})

test('o Lucro Presumido troca PIS e Cofins por CBS e IBS em março', () => {
  const base = { atividade: 'servicos', receita: 10000000, local: 5 }
  const fev = Object.fromEntries(calcularPresumido({ ...base, mes: '2027-02' }).partes)
  assert.deepEqual(fev, { IRPJ: 600000, CSLL: 288000, ISS: 500000, PIS: 65000, Cofins: 300000 })
  const mar = Object.fromEntries(calcularPresumido({ ...base, mes: '2027-03' }).partes)
  assert.deepEqual(mar, { IRPJ: 600000, CSLL: 288000, ISS: 500000, CBS: 988000, IBS: 9500 })
  const comCompras = Object.fromEntries(calcularPresumido({ ...base, mes: '2027-03', compras: 5000000 }).partes)
  assert.equal(comCompras.CBS, 468000)
  assert.equal(Object.fromEntries(calcularPresumido({ ...base, mes: '2027-03', reducao: 30 }).partes).CBS, 691600)
})

test('o acréscimo acima de R$ 5 milhões só pega o excedente e muda para a CSLL em março', () => {
  const receita = 60000000 // R$ 600 mil no mês; passa R$ 183.333,33 do limite mensal
  const partes = mes => Object.fromEntries(calcularPresumido({ atividade: 'servicos', receita, mes }).partes)
  const excedente = receita - 500000000 / 12
  assert.equal(partes('2027-02').CSLL, Math.round((receita + excedente * .1) * .32 * .09))
  assert.equal(partes('2027-03').CSLL, Math.round((receita + excedente * .2) * .32 * .09))
  assert.equal(partes('2027-02').IRPJ, partes('2027-03').IRPJ)
})

test('INSS do empregado é por faixas e para no teto', () => {
  assert.equal(inssEmpregado(162100), 12158)
  assert.equal(inssEmpregado(847555), 98809)
  assert.equal(inssEmpregado(2000000), 98809)
})

test('custo do funcionário muda com o regime', () => {
  const pessoa = { salario: 200000, vinculo: 'clt' }
  const simples = custoDe(pessoa, { regime: 'simples', atividade: 'comercio' })
  assert.deepEqual([simples.fgts, simples.patronal, simples.reservas], [16000, 0, 42000])
  assert.equal(simples.total, 258000)
  assert.equal(custoDe(pessoa, { regime: 'mei' }).patronal, 6000)
  assert.equal(custoDe(pessoa, { regime: 'simples', atividade: 'obras' }).patronal, 44000)
  assert.equal(custoDe({ salario: 200000, vinculo: 'prolabore' }, { regime: 'presumido', atividade: 'servicos' }).total, 240000)
  assert.equal(custoDe({ salario: 200000, vinculo: 'prestador' }, { regime: 'presumido' }).total, 200000)
})

test('resultado e histórico só contam a empresa', () => {
  const itens = [item('a', 'entrada', 1000, '2027-01-10'), item('b', 'saida', 400, '2027-01-11', { categoria: 'Fornecedores' }),
    item('c', 'saida', 100, '2027-01-12'), item('d', 'entrada', 9999, '2027-01-10', { area: 'pessoal' })]
  const r = resultado(itens, '2027-01')
  assert.deepEqual([r.entradas, r.saidas, r.saldo, r.margem], [1000, 500, 500, 50])
  assert.deepEqual(r.linhas, [['Fornecedores', 400], ['Outras despesas', 100]])
  assert.deepEqual(historico(itens, '2027-02').map(h => h.mes), ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02'])
  assert.equal(vendas12(itens, '2027-02'), 1000)
  assert.equal(vendas12(itens, '2027-01'), 0)
})

test('receber uma venda tira da previsão e soma no cliente uma vez só', () => {
  const empresa = lerEmpresa({ empresa: { contatos: [{ id: 'c1' }], receber: [{ id: 'r1', nome: 'Venda', valor: 500, data: '2027-01-05', contatoId: 'c1' }] } })
  const antes = previsao(empresa, [], '2027-01-10')
  assert.deepEqual([antes.entrar, antes.lista[0].atrasada], [500, true])
  assert.equal(porContato(empresa, [], '2027-01-10').get('c1').atrasado, 500)
  const baixa = [item('e1', 'entrada', 500, '2027-01-10', { origem: 'r1', contatoId: 'c1' })]
  assert.equal(aReceber(empresa, baixa, '2027-01-10')[0].recebida, true)
  assert.equal(previsao(empresa, baixa, '2027-01-10').entrar, 0)
  const ficha = porContato(empresa, baixa, '2027-01-10').get('c1')
  assert.deepEqual([ficha.total, ficha.aberto, ficha.vezes], [500, 0, 1])
})

test('o pagamento de uma conta entra no fornecedor dela', () => {
  const empresa = lerEmpresa({ empresa: { contatos: [{ id: 'f1' }] } })
  const itens = [item('k', 'conta', 700, '2027-01-05', { contatoId: 'f1', pagas: 1 }), item('p', 'saida', 700, '2027-01-05', { origem: 'k' })]
  const ficha = porContato(empresa, itens, '2027-01-10').get('f1')
  assert.deepEqual([ficha.total, ficha.aberto], [700, 0])
})

test('sem regime escolhido não há estimativa; a guia vence no dia 20 seguinte', () => {
  assert.equal(impostoDoMes(lerEmpresa({}), [], '2027-01'), null)
  assert.equal(criarGuia(100, '2027-12').data, '2028-01-20')
})

test('o exemplo entra e sai sem tocar no que a pessoa registrou', () => {
  const meu = item('meu', 'saida', 100, '2027-01-02')
  const dados = { itens: [meu], perfil: {} }
  const com = comExemplo(dados, '2027-01-15')
  assert.ok(com.itens.length > 20)
  assert.ok(com.itens.every(i => ['conta', 'divida'].includes(i.tipo) || i.data <= '2027-01-15'))
  assert.equal(new Set(com.itens.map(i => i.id)).size, com.itens.length)
  assert.ok(pagoNaFolha(com.empresa.equipe[0], '2026-12', com.itens))
  assert.deepEqual(semExemplo(com).itens, [meu])
  assert.deepEqual(semExemplo(com).empresa.equipe, [])
})

test('em 2026 a fatia da CBS aparece como PIS e Cofins, com o mesmo total', () => {
  const base = { atividade: 'comercio', receita: 2500000, receita12: 30000000 }
  const antes = calcularSimples({ ...base, mes: '2026-12' }), depois = calcularSimples({ ...base, mes: '2027-03' })
  assert.equal(antes.total, depois.total)
  assert.equal(somar(antes.partes), antes.total)
  assert.ok(antes.partes.some(p => p[0] === 'PIS e Cofins') && !antes.partes.some(p => ['CBS', 'IBS'].includes(p[0])))
})
