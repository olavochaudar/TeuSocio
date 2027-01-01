import { iso, todasCategorias } from './dados.js'
import { valorEmCentavos } from './financas.js'

const regras = [
  ['Alimentação', /ifood|delivery|padaria|mercado|restaurante|lanchonete|pizzaria/],
  ['Transporte', /\buber\b|\bposto |gasolina|estacionamento|onibus|\bmetro |combustivel/],
  ['Casa', /aluguel|energia|\bagua |condominio|internet|\bluz /],
  ['Saúde', /farmacia|drogaria|hospital|clinica|medic|dentista/],
  ['Educação', /escola|\bcurso|faculdade|universidade/],
  ['Assinaturas', /netflix|spotify|prime video|assinatura|disney/],
  ['Impostos', /imposto|ipva|iptu|darf|simples nacional/],
  ['Salário', /salario|folha de pagamento/],
  ['Vendas', /venda|recebimento/],
  ['Lazer', /cinema|teatro|parque/],
]
export const normalizar = t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
export function sugerir(nome) {
  return regras.find(([,regra])=>regra.test(normalizar(nome)+' '))?.[0] || 'Outros'
}

// Na empresa, aluguel e luz não são "Casa": cada um tem a própria categoria.
const daEmpresa = [
  ['Aluguel', /aluguel|condominio/],
  ['Água, luz e internet', /energia|\bagua |internet|\bluz |telefone/],
  ['Marketing', /marketing|anuncio|propaganda|panfleto|\bads /],
  ['Manutenção', /manutencao|conserto|reparo/],
  ['Taxas bancárias', /tarifa|maquininha|taxa do cartao/],
  ['Empréstimos', /emprestimo|financiamento/],
  ['Retirada dos sócios', /retirada|distribuicao de lucro/],
  ['Aporte dos sócios', /aporte/],
]
export function sugerirNaEmpresa(nome) {
  const texto = normalizar(nome) + ' '
  const categoria = /venda|recebimento/.test(texto) ? 'Vendas' : daEmpresa.find(([,regra]) => regra.test(texto))?.[0] || sugerir(nome)
  return ['Casa','Lazer'].includes(categoria) ? 'Outros' : categoria
}

function separar(linha,delim) {
  const campos=['']
  let aspas=false
  for(let i=0;i<linha.length;i++) {
    const c=linha[i]
    if(c==='"') {
      if(aspas && linha[i+1]==='"'){ campos[campos.length-1]+='"'; i++ }
      else aspas=!aspas
    } else if(!aspas && c===delim) campos.push('')
    else campos[campos.length-1]+=c
  }
  if(aspas) throw Error('Aspas incompletas no CSV.')
  return campos.map(v=>v.trim())
}

// Uma quebra de linha entre aspas faz parte do texto e não começa outro registro.
function quebrar(texto) {
  const linhas=['']
  let aspas=false
  for(const c of texto.replace(/\r\n?/g,'\n')) {
    if(c==='"') aspas=!aspas
    if(c==='\n') { if(aspas) linhas[linhas.length-1]+=' '; else linhas.push('') }
    else linhas[linhas.length-1]+=c
  }
  return linhas
}

export function lerExtrato(texto, categoriaDe = sugerir) {
  const [cab,...linhas]=quebrar(texto.trim())
  if(!linhas.length || linhas.length>3000) throw Error('Escolha um CSV com 1 a 3.000 registros.')
  const delim=cab.includes(';')?';':','
  const nomes=separar(cab,delim).map(normalizar)
  const col=(...opcoes)=>nomes.findIndex(n=>opcoes.includes(n))
  const dt=col('data','date'), desc=col('descricao','nome','historico','title','description'), vl=col('valor','amount')
  if([dt,desc,vl].includes(-1)) throw Error('Use as colunas Data, Descrição e Valor.')
  return linhas.filter(l=>l.trim()).map((linha,i)=>{
    const campos=separar(linha,delim)
    const nome=campos[desc] || ''
    const data=(campos[dt]||'').replace(/^(\d{2})\/(\d{2})\/(\d{4})$/,'$3-$2-$1')
    const bruto=(campos[vl]||'').replace(/R\$|\s/g,'')
    const positivo=bruto.replace(/^[+-]/,'')
    const valor=valorEmCentavos(/^\d+\.\d{1,2}$/.test(positivo)?positivo.replace('.',','):positivo)
    const tipoTexto=normalizar(campos[col('tipo')]||'')
    if(campos.length!==nomes.length || !nome || nome.length>200 || !valor || valor>99999999999 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(data) || data!==iso(new Date(data+'T12:00')) ||
      !['','debito','credito','entrada','saida'].includes(tipoTexto) ||
      (bruto.startsWith('-') && ['entrada','credito'].includes(tipoTexto))) throw Error('Confira a data, o tipo e o valor do registro '+(i+1)+'.')
    const tipo=bruto.startsWith('-')||['debito','saida'].includes(tipoTexto)?'saida':'entrada'
    const categoria=todasCategorias.find(c=>normalizar(c)===normalizar(campos[col('categoria')]||''))||categoriaDe(nome)
    return {nome,valor,data,tipo,categoria,id:crypto.randomUUID(),parcelas:1,pagas:0}
  })
}

export function exportar(itens,arquivo) {
  const proteger = s=>'"'+String(s).replace(/^\s*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"'
  const linhas = itens.map(i=>[i.data,proteger(i.nome),((i.tipo==='saida'?-1:1)*i.valor/100).toFixed(2).replace('.',','),i.categoria,i.area].join(';'))
  const url=URL.createObjectURL(new Blob(['\uFEFFData;Descrição;Valor;Categoria;Área\r\n'+linhas.join('\r\n')],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download=arquivo+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
