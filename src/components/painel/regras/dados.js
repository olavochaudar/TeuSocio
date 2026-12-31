const novosModulos = {
  empresa:'Área da empresa',
  automatico:'Automático', cotidiano:'Comida e transporte', agenda:'CalenSócio', tarefas:'Tarefas', planejador:'Planejar gastos',
  assistente:'Assistente', alertas:'Alertas', bancos:'Contas e cartões', relatorios:'Relatórios',
}
export const modulos = {
  ...novosModulos,
  movimentos: 'Movimentações', patrimonio: 'Ativos e passivos', dividas: 'Dívidas e parcelas',
  contas: 'Contas a pagar', orcamento: 'Orçamento', metas: 'Metas',
}
// Contas e cartões são uma ferramenta só. Investimentos saiu da tela, mas os registros
// e a escolha antiga continuam guardados: para voltar, inclua 'investimentos' em `modulos`.
export const visiveis = guardados => {
  const lista = guardados.filter(id => Object.hasOwn(modulos, id) && id !== 'bancos')
  return guardados.includes('bancos') || guardados.includes('cartoes') ? [...lista, 'bancos', 'cartoes'] : lista
}
export const guardar = (escolhidos, antes) => [...escolhidos, ...antes.filter(id => !Object.hasOwn(modulos, id) && id !== 'cartoes')]
export const tipos = {
  investimento:['Investimento','investimentos'],
  entrada: ['Entrada', 'movimentos'], saida: ['Saída', 'movimentos'],
  ativo: ['Ativo', 'patrimonio'], passivo: ['Passivo', 'patrimonio'],
  divida: ['Dívida parcelada', 'dividas'], conta: ['Conta a pagar', 'contas'],
  limite: ['Limite mensal', 'orcamento'], meta: ['Meta', 'metas'],
}
export const categorias = ['Casa','Alimentação','Transporte','Saúde','Educação','Lazer','Assinaturas','Impostos','Salário','Vendas','Fornecedores','Outros']
// Só para a empresa. Empréstimo, aporte e retirada mexem no caixa, mas não são venda nem despesa.
export const categoriasPj = ['Aluguel','Água, luz e internet','Marketing','Manutenção','Taxas bancárias','Empréstimos','Aporte dos sócios','Retirada dos sócios']
export const todasCategorias = [...categorias,...categoriasPj]
export const areas = { pessoal:'Pessoal', negocio:'Negócio' }
export const iso = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
// Reaproveita o formatador: criar um por data deixa as listas longas lentas.
const formatoCurto = new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short',year:'numeric'})
const formatoDoAno = new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'short'})
// O ano só aparece quando não é o atual.
export const curta = data => (data.startsWith(new Date().getFullYear()+'-') ? formatoDoAno : formatoCurto).format(new Date(data+'T12:00'))
export const porData = (a,b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0
export function deslocar(mes, n) {
  const d = new Date(mes+'-01T12:00')
  d.setMonth(d.getMonth()+n)
  return iso(d).slice(0,7)
}

export function exemplos() {
  const d = new Date()
  const mes = iso(d).slice(0,7)
  function dia(delta) {
    const data = new Date()
    data.setDate(d.getDate()+delta)
    return iso(data)
  }
  return [
    ['saida','Supermercado',18640,'Alimentação'],
    ['entrada','Venda no balcão',135000,'Vendas','negocio'],
    ['saida','Combustível',24000,'Transporte'],
    ['saida','Aluguel',150000,'Casa'],
    ['entrada','Salário',485000,'Salário'],
    ['saida','Embalagens',42650,'Fornecedores','negocio'],
    ['ativo','Reserva de emergência',750000,'Outros'],
    ['ativo','Moto',850000,'Transporte'],
    ['ativo','Equipamentos da loja',620000,'Outros','negocio'],
    ['passivo','Empréstimo familiar',120000,'Outros'],
    ['conta','Internet',9990,'Casa','pessoal',dia(1)],
    ['conta','Energia elétrica',18450,'Casa','pessoal',dia(4)],
    ['conta','Plano de saúde',32000,'Saúde','pessoal',dia(8)],
    ['divida','Notebook',360000,'Outros','negocio',deslocar(mes,-2)+'-15',12,2],
    ['limite','Alimentação',90000,'Alimentação'],
    ['limite','Transporte',45000,'Transporte'],
    ['meta','Viagem em família',240000,'Lazer','pessoal',dia(180),1,0,600000],
  ].map(([tipo,nome,valor,categoria,area='pessoal',data=iso(d),parcelas=1,pagas=0,alvo],i)=>
    ({id:'ex-'+i,tipo,nome,valor,categoria,area,data,parcelas,pagas,alvo})).concat([
    {id:'ex-b1',tipo:'banco',marca:'nubank',nome:'Nubank',valor:120000},
    {id:'ex-b2',tipo:'banco',marca:'itau',nome:'Itaú da loja',valor:245000,area:'negocio'},
    {id:'ex-c1',tipo:'cartao',marca:'nubank',bandeira:'mastercard',nome:'Nubank',valor:500000},
    {id:'ex-p1',tipo:'divida',cartaoId:'ex-c1',nome:'Geladeira',valor:180000,categoria:'Casa',data:dia(3),parcelas:6},
    {id:'ex-s1',tipo:'saida',nome:'iFood',valor:6200,categoria:'Alimentação',servico:'ifood',bancoId:'ex-b1'},
    {id:'ex-s2',tipo:'saida',nome:'Uber',valor:2450,categoria:'Transporte',servico:'uber',bancoId:'ex-b1'},
  ].map(i=>({categoria:'Outros',area:'pessoal',data:iso(d),parcelas:1,pagas:0,...i})))
}

// Lê o registro antigo, que guardava pessoal e empresa juntos. Só leitura: ele fica como cópia de segurança.
export function carregarAntigo(usuario, memoria = localStorage) {
  const chave = 'teusocio:painel:v2:'+usuario.id
  const original = memoria.getItem(chave)
  if (original) {
    const dados = JSON.parse(original)
    if (!Array.isArray(dados.itens) || !dados.perfil || !Array.isArray(dados.modulos)) throw Error()
    if (!dados.versaoFerramentas) {
      dados.modulos = [...new Set([...dados.modulos,...Object.keys(novosModulos)])]
      dados.versaoFerramentas = 1
    }
    if (!dados.versaoRotina) {
      dados.modulos = [...new Set([...dados.modulos,'agenda','tarefas','planejador'])]
      dados.versaoRotina = 1
    }
    if (!dados.versaoCotidiano) {
      dados.modulos = [...new Set([...dados.modulos,'cotidiano'])]
      dados.versaoCotidiano = 1
    }
    if (!dados.versaoAutomatico) {
      dados.modulos = [...new Set([...dados.modulos,'automatico'])]
      dados.versaoAutomatico = 1
    }
    if (!dados.versaoEmpresa) {
      dados.modulos = [...new Set([...dados.modulos,'empresa'])]
      dados.versaoEmpresa = 1
    }
    return dados
  }
  const anteriores = JSON.parse(memoria.getItem('teusocio:movimentos:v1:'+usuario.id))
  if (!anteriores) return null
  const itens = anteriores.map(i=>({...i,nome:i.descricao,data:iso(new Date(i.data)),parcelas:1,pagas:0}))
  const meta = usuario.user_metadata ?? {}
  const perfil = {nome:meta.full_name || meta.name || '',empresa:meta.empresa || '',filtro:'todos'}
  return {versaoEmpresa:1,versaoAutomatico:1,versaoCotidiano:1,versaoRotina:1,versaoFerramentas:1,itens,perfil,modulos:Object.keys(modulos)}
}
