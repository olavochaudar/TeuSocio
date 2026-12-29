// Cadastros da empresa: pessoa da equipe, contato, venda a receber e as baixas. Nada aqui movimenta dinheiro.
import { useState } from 'react'
import { CampoValor, Janela, Opcoes } from '../Campos'
import { decimal, moeda, valorEmCentavos } from '../regras/financas'
import { curta, iso } from '../regras/dados'
import { custoDe, vinculos } from '../regras/impostos'
import { chaveFolha } from '../regras/empresa'
import { nomeMes } from '../regras/texto'

const ERRO_VALOR = 'Digite um valor positivo em reais, como 1.250,00.'
const LIMITE = 99999999999
const novoId = () => crypto.randomUUID()
const trocar = (lista, item) => lista.some(i => i.id === item.id) ? lista.map(i => i.id === item.id ? item : i) : [...lista, item]
const papel = tipo => tipo === 'cliente' ? 'cliente' : 'fornecedor'

export function Janelas({ janela, fechar, empresa, itens, hoje, mes, salvarEmpresa, mudar }) {
  const { tipo, item } = janela
  const [erro, setErro] = useState('')
  const [vinculo, setVinculo] = useState(item?.vinculo || 'clt')
  const gravar = (parte, novos, texto) => {
    const falha = salvarEmpresa({ ...empresa, ...parte }, novos, texto)
    if (falha) setErro(falha)
    else fechar()
  }
  const comum = { fechar, erro }
  const ler = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) }
  const bancos = itens.filter(i => i.tipo === 'banco' && i.area === 'negocio')
  const conta = bancos.length > 0 && <label>Conta bancária<select name="bancoId" defaultValue="">
    <option value="">Sem vínculo bancário</option>{bancos.map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}</select></label>
  const excluir = item && <button type="button" className="fin-link cp-excluir" onClick={() => mudar({ tipo: 'excluir', de: tipo, item })}>Excluir cadastro</button>

  if (tipo === 'pessoa') return <Janela {...comum} titulo={item ? 'Editar pessoa' : 'Nova pessoa'} acao="Salvar" salvar={e => {
    const f = ler(e)
    const salario = valorEmCentavos(f.salario)
    if (!f.nome.trim()) return setErro('Informe o nome.')
    if (!salario || salario > LIMITE) return setErro(ERRO_VALOR)
    gravar({ equipe: trocar(empresa.equipe, { id: item?.id || novoId(), nome: f.nome.trim(), cargo: f.cargo.trim(), salario, vinculo, dia: Number(f.dia), inicio: f.inicio }) })
  }}>
    <label>Nome ou apelido<input name="nome" required maxLength={65} autoComplete="off" defaultValue={item?.nome} placeholder="Ex. Ana" /></label>
    <label>Função (opcional)<input name="cargo" maxLength={40} autoComplete="off" defaultValue={item?.cargo} placeholder="Ex. Atendente" /></label>
    <Opcoes legenda="Vínculo" nome="vinculo" modo="chips" valor={vinculo} mudar={setVinculo} opcoes={Object.entries(vinculos)} />
    <CampoValor rotulo={vinculo === 'clt' ? 'Salário bruto por mês' : 'Valor por mês'} name="salario" required defaultValue={decimal(item?.salario)} />
    <div className="cp-par">
      <label>Dia de pagar<input name="dia" type="number" min="1" max="31" required defaultValue={item?.dia ?? 5} /></label>
      <label>Começou em<input name="inicio" type="date" min="1950-01-01" max="2200-12-31" required defaultValue={item?.inicio || hoje} /></label>
    </div>
    <p>Guarde só o necessário. Não anote CPF, documentos nem dados bancários.</p>
    {excluir}
  </Janela>

  if (tipo === 'cliente' || tipo === 'fornecedor') return <Janela {...comum} titulo={(item ? 'Editar ' : 'Novo ') + papel(tipo)} acao="Salvar" salvar={e => {
    const f = ler(e)
    if (!f.nome.trim()) return setErro('Informe o nome.')
    gravar({ contatos: trocar(empresa.contatos, { id: item?.id || novoId(), tipo, nome: f.nome.trim(), telefone: f.telefone.trim(), email: f.email?.trim() ?? '', nota: f.nota.trim() }) })
  }}>
    <label>Nome<input name="nome" required maxLength={65} autoComplete="off" defaultValue={item?.nome} placeholder={tipo === 'cliente' ? 'Ex. Buffet da Praça' : 'Ex. Distribuidora Central'} /></label>
    <label>Telefone (opcional)<input name="telefone" type="tel" maxLength={20} autoComplete="off" defaultValue={item?.telefone} /></label>
    {/* Cadastro novo não pede e-mail. Quem já tem um guardado continua podendo ver, mudar ou apagar. */}
    {item?.email && <label>E-mail (opcional)<input name="email" type="email" maxLength={80} autoComplete="off" defaultValue={item?.email} /></label>}
    <label>Anotação (opcional)<input name="nota" maxLength={120} autoComplete="off" defaultValue={item?.nota} placeholder={tipo === 'cliente' ? 'Ex. Prefere entrega de manhã' : 'Ex. Entrega às terças'} /></label>
    <p>Só o nome é necessário. Não anote CPF, CNPJ, endereço nem dados bancários.</p>
    {excluir}
  </Janela>

  if (tipo === 'receber') {
    const clientes = empresa.contatos.filter(c => c.tipo === 'cliente')
    return <Janela {...comum} titulo={item ? 'Editar venda a receber' : 'Venda a receber'} acao="Salvar" salvar={e => {
      const f = ler(e)
      const valor = valorEmCentavos(f.valor)
      if (!f.nome.trim()) return setErro('Informe o que foi vendido.')
      if (!valor || valor > LIMITE) return setErro(ERRO_VALOR)
      gravar({ receber: trocar(empresa.receber, { id: item?.id || novoId(), nome: f.nome.trim(), valor, data: f.data, contatoId: f.contatoId || null }) })
    }}>
      <CampoValor rotulo="Valor" name="valor" required defaultValue={decimal(item?.valor)} />
      <label>O que foi vendido<input name="nome" required maxLength={65} autoComplete="off" defaultValue={item?.nome} placeholder="Ex. Encomenda de sábado" /></label>
      {clientes.length > 0 && <label>Cliente<select name="contatoId" defaultValue={item?.contatoId || janela.contatoId || ''}>
        <option value="">Não informar</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>}
      <label>Quando deve entrar<input name="data" type="date" required min="1950-01-01" max="2200-12-31" defaultValue={item?.data || hoje} /></label>
      <p>Só entra no caixa quando você marcar como recebida.</p>
      {excluir}
    </Janela>
  }

  if (tipo === 'baixa') return <Janela {...comum} titulo="Anotar recebimento" acao="Salvar anotação" salvar={e => {
    const f = ler(e)
    gravar({}, [{ id: novoId(), tipo: 'entrada', nome: item.nome, valor: item.valor, categoria: 'Vendas', area: 'negocio', data: f.data, parcelas: 1, pagas: 0, bancoId: f.bancoId || null, origem: item.id, contatoId: item.contatoId || null }, ...itens], 'Venda recebida. Entrou no caixa.')
  }}>
    <p>{item.nome} · previsto para {curta(item.data)}</p>
    <h2>{moeda(item.valor)}</h2>
    {conta}
    <label>Data em que entrou<input name="data" type="date" required min="1950-01-01" max={hoje} defaultValue={hoje} /></label>
    <p>Só anota o que você já recebeu. O Teu Sócio não faz cobrança.</p>
  </Janela>

  if (tipo === 'folha') {
    const { liquido, inss } = custoDe(item, empresa)
    const [ano, m] = mes.split('-').map(Number)
    const fimDoMes = iso(new Date(ano, m, 0))
    return <Janela {...comum} titulo="Anotar pagamento feito" acao="Salvar anotação" salvar={e => {
      const f = ler(e)
      const valor = valorEmCentavos(f.valor)
      if (!valor || valor > LIMITE) return setErro(ERRO_VALOR)
      gravar({}, [{ id: novoId(), tipo: 'saida', nome: (item.vinculo === 'clt' ? 'Salário de ' : 'Pagamento de ') + item.nome, valor, categoria: 'Salário', area: 'negocio', data: f.data, parcelas: 1, pagas: 0, bancoId: f.bancoId || null, origem: chaveFolha(item, mes) }, ...itens], 'Pagamento anotado no caixa.')
    }}>
      <p>{item.nome} · {nomeMes(mes)} de {ano}</p>
      <CampoValor rotulo="Valor pago" name="valor" required defaultValue={decimal(liquido)}
        ajuda={inss > 0 ? 'Sugestão: ' + moeda(item.salario) + ' menos ' + moeda(inss) + ' de INSS. Mude se houve outro desconto.' : undefined} />
      {conta}
      <label>Data do pagamento<input name="data" type="date" required min="1950-01-01" max={hoje} defaultValue={fimDoMes < hoje ? fimDoMes : hoje} /></label>
      <p>Só anota o que você já pagou. O Teu Sócio não faz o pagamento.</p>
    </Janela>
  }

  // Exclusão: o que já entrou ou saiu do caixa continua no extrato, só perde a ligação.
  const { de } = janela
  return <Janela {...comum} titulo="Excluir cadastro?" perigo acao="Confirmar exclusão" salvar={e => {
    e.preventDefault()
    const fica = lista => lista.filter(i => i.id !== item.id)
    if (de === 'pessoa') return gravar({ equipe: fica(empresa.equipe) }, itens.map(i => i.origem?.startsWith(item.id + ':') ? { ...i, origem: null } : i), 'Cadastro excluído.')
    if (de === 'receber') return gravar({ receber: fica(empresa.receber) }, undefined, 'Venda a receber excluída.')
    gravar({ contatos: fica(empresa.contatos), receber: empresa.receber.map(r => r.contatoId === item.id ? { ...r, contatoId: null } : r) },
      itens.map(i => i.contatoId === item.id ? { ...i, contatoId: null } : i), 'Cadastro excluído.')
  }}>
    <p>Remover “{item.nome}”? {de === 'receber' ? 'Ela sai da previsão do caixa.' : 'O que já está no caixa continua lá.'}</p>
  </Janela>
}
