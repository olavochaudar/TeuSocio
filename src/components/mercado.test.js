import assert from 'node:assert/strict'
import test from 'node:test'
import { atualizar, endereco, lerSerie, series } from './painel/regras/mercado.js'
import { diasDoPrazo, impostoLetras, impostoRegressivo, lerPercentual, simular } from './painel/regras/simulador.js'

// Taxas SINTÉTICAS, escolhidas para a conta fechar de cabeça.
const taxas = { cdi:10, selic:10, poupanca:.5, ipca:5 }
const base = { valor:100000, meses:12, hoje:'2026-12-24', cdb:100, letra:100, taxas }
const por = r => Object.fromEntries(r.opcoes.map(o => [o.id,o]))

test('endereço leva só a série e as datas', () => {
  assert.equal(endereco(series.dolar,'2026-01-10'),
    'https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados?formato=json&dataInicial=26/11/2025&dataFinal=10/01/2026')
})

test('série é ordenada, ignora data futura e valor inválido', () => {
  const r = lerSerie([{data:'28/12/2026',valor:'9'},{data:'24/12/2026',valor:'5.6779'},{data:'23/12/2026',valor:'5.6568'},{data:'22/12/2026',valor:''}],'2026-12-24')
  assert.deepEqual(r,[{data:'2026-12-23',valor:5.6568},{data:'2026-12-24',valor:5.6779}])
  assert.throws(() => lerSerie([],'2026-12-24'))
  assert.throws(() => lerSerie({erro:'x'},'2026-12-24'))
})

test('falha em uma série mantém o último valor e avisa', async t => {
  t.mock.method(globalThis,'fetch',async url => url.includes('.sgs.1/') ? { ok:false, status:503 } : { ok:true, json:async()=>[{data:'24/12/2026',valor:'2'}] })
  const antigo = [{data:'2026-12-23',valor:5}]
  const r = await atualizar('2026-12-24',{ em:7, series:{ dolar:antigo } })
  assert.deepEqual(r.falhas,['dolar'])
  assert.deepEqual(r.dados.series.dolar,antigo)
  assert.equal(r.dados.series.euro[0].valor,2)
  assert.equal(r.dados.em,7)
})

test('faixas do imposto regressivo mudam no dia certo', () => {
  assert.deepEqual([180,181,360,361,720,721].map(impostoRegressivo),[.225,.2,.2,.175,.175,.15])
})

test('LCI e LCA passam a pagar 5% em 2027', () => {
  assert.equal(impostoLetras('2026-12-31'),0)
  assert.equal(impostoLetras('2027-01-01'),.05)
  assert.equal(por(simular({...base,hoje:'2027-01-01'})).letra.liquido,109500)
})

test('prazo em dias corridos, com fim de mês', () => {
  assert.equal(diasDoPrazo('2026-12-24',12),365)
  assert.equal(diasDoPrazo('2026-08-31',6),181)
})

test('um ano a 10%: bruto, imposto e líquido', () => {
  const { cdb, letra, poupanca, tesouro } = por(simular(base))
  assert.deepEqual([cdb.bruto,cdb.imposto,cdb.liquido],[110000,1750,108250])
  assert.equal(letra.liquido,110000)
  assert.equal(poupanca.liquido,106168)
  assert.deepEqual([tesouro.liquido,tesouro.custo],[108250,0])
  assert.equal(simular(base).inflacao,105000)
})

test('custódia do Tesouro só sobre o que passa de R$ 10 mil e aviso do FGC', () => {
  assert.equal(por(simular({...base,valor:2000000})).tesouro.custo,2200)
  const alto = por(simular({...base,valor:24000000}))
  assert.equal(alto.cdb.acimaFgc,true)
  assert.equal(alto.tesouro.acimaFgc,false)
})

test('ordem do maior para o menor e percentual digitado', () => {
  const liquidos = simular({...base,letra:60}).opcoes.map(o=>o.liquido)
  assert.deepEqual(liquidos,[...liquidos].sort((a,b)=>b-a))
  assert.deepEqual(['95,5','100','0','201','abc',''].map(lerPercentual),[95.5,100,null,null,null,null])
})
