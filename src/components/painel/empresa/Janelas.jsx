// Cadastros da empresa: pessoa da equipe, contato, venda a receber e as baixas. Nada aqui movimenta dinheiro.
import { useState } from 'react'
import { CampoValor, Janela, Opcoes } from '../Campos'
import { IconeRegistro } from '../Icones'
import { decimal, moeda, saldoEmCentavos, valorEmCentavos } from '../regras/financas'
import { curta, iso } from '../regras/dados'
import { custoDe, vinculos } from '../regras/impostos'
import { chaveFolha, doNegocio } from '../regras/empresa'
import { LIMITE, lerBaixa, lerDetalhes } from '../regras/baixa'
import { centrosDe } from '../regras/dre'
import { saldoEm } from '../regras/fluxo'
import { parcelasDe } from '../regras/motor'
import { categoriasDe, produtos } from '../regras/produtos'
import { comTarefas } from '../../../acesso/recursos'
import { CamposBaixa, MaisDetalhes, useAnexos } from './Detalhes'
import { nomeMes } from '../regras/texto'
import { emailValido, montarAviso } from '../regras/avisoTarefa'
import { PRAZO_MAXIMO, repetido, somarDias } from '../regras/contatos'
import { LIMITE_DETALHES, PERMISSAO_NOVA, permissoes, prioridades, situacoes } from '../regras/tarefasEquipe'

const ERRO_VALOR = 'Digite um valor positivo em reais, como 1.250,00.'
const novoId = () => crypto.randomUUID()
const trocar = (lista, item) => lista.some(i => i.id === item.id) ? lista.map(i => i.id === item.id ? item : i) : [...lista, item]
const papel = tipo => tipo === 'cliente' ? 'cliente' : 'fornecedor'

export function Janelas({ janela, fechar, empresa, itens, hoje, mes: mesAberto, salvarEmpresa, mudar, abrir, navegar, dinheiro, correio, perfil }) {
  const { tipo, item, mes = mesAberto } = janela
  const anexos = useAnexos(['receber', 'excluir'].includes(tipo) ? item?.anexos : undefined)
  const [modo, setModo] = useState('uma')
  const [quando, setQuando] = useState(item?.data || janela.data || hoje)
  const [erro, setErro] = useState('')
  const [vinculo, setVinculo] = useState(item?.vinculo || 'clt')
  const [pessoaId, setPessoa] = useState(item?.pessoaId || janela.pessoaId || (empresa.equipe.length === 1 ? empresa.equipe[0].id : ''))
  const [enviar, setEnviar] = useState(item?.avisar ?? true)
  const [prioridade, setPrioridade] = useState(item?.prioridade || 'normal')
  const [copiado, setCopiado] = useState('')
  const gravar = (parte, novos, texto) => {
    const falha = salvarEmpresa({ ...empresa, ...parte }, novos, texto)
    if (falha) return setErro(falha)
    if (tipo === 'receber') anexos.confirmar()
    fechar()
  }
  const comum = { fechar, erro }
  const ler = e => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) }
  const bancos = itens.filter(i => i.tipo === 'banco' && i.area === 'negocio')
  const conta = bancos.length > 0 && <label>Conta bancária<select name="bancoId" defaultValue={bancos.length === 1 ? bancos[0].id : ''}>
    <option value="">Sem vínculo bancário</option>{bancos.map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}</select></label>
  const excluir = item && <button type="button" className="fin-link cp-excluir" onClick={() => mudar({ tipo: 'excluir', de: tipo, item })}>Excluir cadastro</button>

  if (tipo === 'pessoa') return <Janela {...comum} titulo={item ? 'Editar pessoa' : 'Nova pessoa'} acao="Salvar" salvar={e => {
    const f = ler(e)
    const salario = valorEmCentavos(f.salario)
    if (!f.nome.trim()) return setErro('Informe o nome.')
    const email = f.email?.trim() ?? item?.email ?? ''
    if (email && !emailValido(email)) return setErro('Confira o e-mail. Use o formato nome@exemplo.com.')
    if (!salario || salario > LIMITE) return setErro(ERRO_VALOR)
    gravar({ equipe: trocar(empresa.equipe, { id: item?.id || novoId(), nome: f.nome.trim(), cargo: f.cargo.trim(), ...(comTarefas && { email, permissao: f.permissao }), salario, vinculo, dia: Number(f.dia), inicio: f.inicio }) })
  }}>
    <label>Nome ou apelido<input name="nome" required maxLength={65} autoComplete="off" defaultValue={item?.nome} placeholder="Ex. Ana" /></label>
    <label>Função (opcional)<input name="cargo" maxLength={40} autoComplete="off" defaultValue={item?.cargo} placeholder="Ex. Atendente" /></label>
    {comTarefas && <><label>E-mail (opcional)<input name="email" type="email" maxLength={254} autoComplete="off" defaultValue={item?.email} placeholder="nome@exemplo.com" /><small>Usado só para as tarefas desta pessoa.</small></label>
    <label>Permissão nas tarefas<select name="permissao" defaultValue={item ? item.permissao || 'nenhuma' : PERMISSAO_NOVA}>{Object.entries(permissoes).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select><small>Ela nunca vê salários, caixa nem as tarefas dos outros.</small></label></>}
    <Opcoes legenda="Vínculo" nome="vinculo" modo="chips" valor={vinculo} mudar={setVinculo} opcoes={Object.entries(vinculos)} />
    <CampoValor rotulo={vinculo === 'clt' ? 'Salário bruto por mês' : 'Valor por mês'} name="salario" required defaultValue={decimal(item?.salario)} />
    <div className="cp-par">
      <label>Dia de pagar<input name="dia" type="number" min="1" max="31" required defaultValue={item?.dia ?? 5} /></label>
      <label>Começou em<input name="inicio" type="date" min="1950-01-01" max="2200-12-31" required defaultValue={item?.inicio || hoje} /></label>
    </div>
    <p>Guarde só o necessário. Não anote CPF, documentos nem dados bancários.</p>
    {excluir}
  </Janela>

  if (tipo === 'tarefa') {
    const pessoa = empresa.equipe.find(p => p.id === pessoaId)
    return <Janela {...comum} titulo={item ? 'Editar tarefa' : 'Nova tarefa'} acao="Salvar tarefa" salvar={e => {
      const f = ler(e)
      if (!pessoa) return setErro('Escolha quem vai fazer.')
      if (!f.titulo.trim()) return setErro('Diga o que precisa ser feito.')
      const email = f.email?.trim() ?? pessoa.email ?? ''
      if (email && !emailValido(email)) return setErro('Confira o e-mail. Use o formato nome@exemplo.com.')
      if (enviar && !email) return setErro('Informe o e-mail de ' + pessoa.nome + ' ou desligue os e-mails desta tarefa.')
      const tarefa = { ...item, id: item?.id || novoId(), pessoaId, titulo: f.titulo.trim(), detalhes: f.detalhes.trim(), data: f.data, hora: f.hora, prioridade, situacao: f.situacao || 'a_fazer', avisar: enviar }
      const nova = { ...empresa, tarefas: trocar(empresa.tarefas, tarefa), equipe: email === (pessoa.email ?? '') ? empresa.equipe : trocar(empresa.equipe, { ...pessoa, email }) }
      const falha = salvarEmpresa(nova, undefined, 'Tarefa salva.')
      if (falha) return setErro(falha)
      if (enviar && !correio.existe) return mudar({ tipo: 'aviso', item: tarefa })
      fechar()
      // Quem decide se há e-mail a mandar é o banco. Aqui só adianta a fila.
      if (correio.ligado) correio.enviar(nova, tarefa.id)
    }}>
      <label>Quem vai fazer<select name="pessoaId" required value={pessoaId} onChange={e => setPessoa(e.target.value)}><option value="">Escolha a pessoa</option>{empresa.equipe.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
      <label>O que fazer<input name="titulo" required maxLength={100} autoComplete="off" defaultValue={item?.titulo} placeholder="Ex. Conferir o estoque" /></label>
      <label>Detalhes (opcional)<textarea name="detalhes" rows={5} maxLength={LIMITE_DETALHES} defaultValue={item?.detalhes} placeholder="Passo a passo, materiais, local, com quem falar" /></label>
      <div className="cp-par"><label>Prazo<input name="data" type="date" required min="2000-01-01" max="2200-12-31" defaultValue={item?.data || hoje} /></label>
        <label>Hora (opcional)<input name="hora" type="time" defaultValue={item?.hora} /></label></div>
      <Opcoes legenda="Prioridade" nome="prioridade" valor={prioridade} mudar={setPrioridade} opcoes={Object.entries(prioridades)} />
      {item && <label>Situação<select name="situacao" defaultValue={item.situacao}>{Object.entries(situacoes).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}</select></label>}
      <label className="em-marcar"><input type="checkbox" checked={enviar} onChange={e => setEnviar(e.target.checked)} /><span>Avisar por e-mail</span></label>
      {enviar && pessoa && (pessoa.email ? <p>{pessoa.email} recebe a tarefa, as mudanças e o lembrete do prazo. As respostas vão para o seu e-mail.</p>
        : <label>E-mail de {pessoa.nome}<input key={pessoa.id} name="email" type="email" maxLength={254} autoComplete="off" placeholder="nome@exemplo.com" /><small>Fica salvo no cadastro dela.</small></label>)}
      {enviar && correio.existe && correio.pronto && !correio.ligado && <p>O e-mail da empresa ainda não está conectado. A tarefa será salva sem aviso.</p>}
      <p>Não coloque senhas nem dados bancários nos detalhes.</p>
      {excluir}
    </Janela>
  }

  if (tipo === 'aviso') {
    const pessoa = empresa.equipe.find(p => p.id === item.pessoaId)
    const { assunto, texto } = montarAviso({ ...item, pessoa: pessoa.nome, empresa: perfil.empresa?.trim() || 'Minha empresa', link: (pessoa.permissao || 'nenhuma') !== 'nenhuma' && window.location.origin + '/tarefa' })
    const [para, sobre, corpo] = [pessoa.email, assunto, texto.replace(/\n/g, '\r\n')].map(encodeURIComponent)
    return <Janela {...comum} titulo="E-mail da tarefa">
      {!correio.existe && <p>Demonstração: nenhum e-mail foi enviado. É assim que ele chega.</p>}
      <dl className="em-email"><div><dt>Para</dt><dd>{pessoa.email || 'sem e-mail cadastrado'}</dd></div><div><dt>Assunto</dt><dd>{assunto}</dd></div></dl>
      <p className="em-carta">{texto}</p>
      <div className="em-carta-acoes">
        {pessoa.email && <><a className="fin-link" href={'https://mail.google.com/mail/?view=cm&fs=1&to=' + para + '&su=' + sobre + '&body=' + corpo} target="_blank" rel="noopener noreferrer">Abrir no Gmail</a>
          <a className="fin-link" href={'mailto:' + para + '?subject=' + sobre + '&body=' + corpo}>Abrir em outro e-mail</a></>}
        <button type="button" className="fin-link" onClick={() => navigator.clipboard.writeText(texto).then(() => setCopiado('Texto copiado.'), () => setCopiado('Não deu para copiar. Selecione o texto acima.'))}>Copiar texto</button>
      </div>
      <small role="status">{copiado}</small>
    </Janela>
  }

  if (tipo === 'cliente' || tipo === 'fornecedor') return <Janela {...comum} titulo={(item ? 'Editar ' : 'Novo ') + papel(tipo)} acao="Salvar" salvar={e => {
    const f = ler(e)
    if (!f.nome.trim()) return setErro('Informe o nome.')
    const nome = f.nome.trim(), prazo = Number(f.prazo || 0)
    if (nome !== item?.nome && repetido(empresa.contatos, { id: item?.id, tipo, nome })) return setErro('Já existe um ' + papel(tipo) + ' com esse nome. Acrescente algo para diferenciar, como o bairro.')
    if (!Number.isInteger(prazo) || prazo < 0 || prazo > PRAZO_MAXIMO) return setErro('Use um prazo de 0 a ' + PRAZO_MAXIMO + ' dias.')
    const extra = { falar: f.falar.trim(), oferece: f.oferece?.trim(), prazo, arquivado: !!f.arquivado }
    gravar({ contatos: trocar(empresa.contatos, { id: item?.id || novoId(), tipo, nome, telefone: f.telefone.trim(), email: f.email?.trim() ?? '', nota: f.nota.trim(), ...Object.fromEntries(Object.entries(extra).filter(e => e[1])) }) })
  }}>
    <label>Nome<input name="nome" required maxLength={65} autoComplete="off" defaultValue={item?.nome} placeholder={tipo === 'cliente' ? 'Ex. Buffet da Praça' : 'Ex. Distribuidora Central'} /></label>
    {tipo === 'fornecedor' && <label>O que fornece (opcional)<input name="oferece" maxLength={80} autoComplete="off" defaultValue={item?.oferece} placeholder="Ex. Farinha e açúcar" /></label>}
    <label>Telefone com DDD (opcional)<input name="telefone" type="tel" maxLength={20} autoComplete="off" defaultValue={item?.telefone} /></label>
    <label>Com quem falar (opcional)<input name="falar" maxLength={60} autoComplete="off" defaultValue={item?.falar} placeholder="Ex. Carla, das compras" /></label>
    <label>Prazo combinado, em dias (opcional)<input name="prazo" type="number" min="0" max={PRAZO_MAXIMO} inputMode="numeric" defaultValue={item?.prazo || ''} placeholder="Ex. 28" /><small>{tipo === 'cliente' ? 'Preenche a data das próximas vendas a receber.' : 'Preenche o vencimento das próximas contas.'}</small></label>
    {/* Cadastro novo não pede e-mail. Quem já tem um guardado continua podendo ver, mudar ou apagar. */}
    {item?.email && <label>E-mail (opcional)<input name="email" type="email" maxLength={80} autoComplete="off" defaultValue={item?.email} /></label>}
    <label>Anotação (opcional)<input name="nota" maxLength={120} autoComplete="off" defaultValue={item?.nota} placeholder={tipo === 'cliente' ? 'Ex. Prefere entrega de manhã' : 'Ex. Entrega às terças'} /></label>
    {item && <label className="em-marcar"><input type="checkbox" name="arquivado" defaultChecked={item.arquivado} /><span>Arquivar: sai da lista, mas o histórico continua</span></label>}
    <p>Só o nome é necessário. Não anote CPF, CNPJ, endereço nem dados bancários.</p>
    {excluir}
  </Janela>

  if (tipo === 'receber') {
    const clientes = empresa.contatos.filter(c => c.tipo === 'cliente' && (!c.arquivado || c.id === (item?.contatoId || janela.contatoId)))
    const recebido = item ? itens.filter(i => i.tipo === 'entrada' && i.origem === item.id).reduce((s, i) => s + i.valor, 0) : 0
    // A venda pertence ao mês em que foi feita, não ao mês em que o dinheiro entra.
    const mesDaVenda = quando < hoje ? quando.slice(0, 7) : hoje.slice(0, 7)
    return <Janela {...comum} titulo={item ? 'Editar venda a receber' : 'Venda a receber'} acao="Salvar" salvar={e => {
      const f = ler(e)
      const valor = valorEmCentavos(f.valor)
      if (!f.nome.trim()) return setErro('Informe o que foi vendido.')
      if (!valor || valor > LIMITE) return setErro(ERRO_VALOR)
      if (valor <= recebido) return setErro('Você já recebeu ' + moeda(recebido) + ' desta venda. O valor total precisa ser maior.')
      const { competencia: _antes, centro: _centro, anexos: _anexos, categoria: _categoria, ...fica } = item || {}
      const venda = { ...fica, id: item?.id || novoId(), nome: f.nome.trim(), valor, data: f.data, contatoId: f.contatoId || null, ...(f.categoria !== 'Vendas' && { categoria: f.categoria }), ...lerDetalhes(f, f.data), ...anexos.extra }
      if (item || modo === 'uma') return gravar({ receber: trocar(empresa.receber, venda) })
      const n = Number(f.vezes)
      if (!Number.isInteger(n) || n < 2 || n > 60 || valor < n) return setErro('Use de 2 a 60 vezes.')
      const serie = novoId()
      const { anexos: notas, competencia, ...base } = venda
      const partes = parcelasDe({ ...base, tipo: 'divida', valor: modo === 'parcelas' ? valor : n, parcelas: n, pagas: 0 })
      gravar({ receber: [...empresa.receber, ...partes.map((p, i) => ({ ...base, id: novoId(), serie, data: p.data, ...(i === 0 && notas && { anexos: notas }),
        ...(modo === 'parcelas' && { valor: p.valor, numero: p.numero, parcelas: n, competencia: competencia || f.data.slice(0, 7) }) }))] }, undefined, modo === 'parcelas' ? 'Venda dividida em ' + n + ' parcelas.' : n + ' vendas a receber criadas.')
    }}>
      <CampoValor rotulo={item || modo !== 'mensal' ? 'Valor total' : 'Valor de cada mês'} name="valor" required defaultValue={decimal(item?.valor)} ajuda={item?.parcelas > 1 ? 'Só a parcela ' + item.numero + ' de ' + item.parcelas + '.' : undefined} />
      {!item && <Opcoes legenda="Como vai receber?" nome="modo" valor={modo} mudar={setModo} opcoes={[['uma', 'De uma vez'], ['parcelas', 'Parcelado'], ['mensal', 'Todo mês']]} />}
      {!item && modo !== 'uma' && <label>{modo === 'parcelas' ? 'Em quantas parcelas?' : 'Por quantos meses?'}<input type="number" name="vezes" min="2" max="60" required defaultValue="3" /></label>}
      <label>O que foi vendido<input name="nome" required maxLength={65} autoComplete="off" defaultValue={item?.nome} placeholder="Ex. Encomenda de sábado" /></label>
      {clientes.length > 0 && <label>Cliente<select name="contatoId" defaultValue={item?.contatoId || janela.contatoId || ''} onChange={e => { const prazo = !item && clientes.find(c => c.id === e.target.value)?.prazo; if (prazo) setQuando(somarDias(hoje, prazo)) }}>
        <option value="">Não informar</option>{clientes.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>}
      <label>{!item && modo !== 'uma' ? 'Quando entra a primeira' : 'Quando deve entrar'}<input name="data" type="date" required min="1950-01-01" max="2200-12-31" value={quando} onChange={e => setQuando(e.target.value)} /></label>
      <MaisDetalhes {...{ item, anexos }} centros={centrosDe(empresa, itens)} rotuloMes="Mês da venda" competencia={item || modo === 'mensal' ? quando.slice(0, 7) : mesDaVenda}>
        <label>Categoria<select name="categoria" defaultValue={item?.categoria || 'Vendas'}>{categoriasDe(produtos.pj, item?.categoria).map(c => <option key={c}>{c}</option>)}</select></label>
      </MaisDetalhes>
      <p>Só entra no caixa quando você marcar como recebida.</p>
      {excluir}
    </Janela>
  }

  if (tipo === 'baixa') return <Janela {...comum} titulo="Anotar recebimento" acao="Salvar anotação" salvar={e => {
    const f = ler(e)
    const { erro: problema, ...baixa } = lerBaixa(f.valor, item.valor, f.resto)
    if (problema) return setErro(problema)
    gravar({}, [{ id: novoId(), tipo: 'entrada', nome: item.nome, ...baixa, ...(item.centro && { centro: item.centro }), categoria: item.categoria || 'Vendas', area: 'negocio', data: f.data, parcelas: 1, pagas: 0, bancoId: f.bancoId || null, origem: item.id, contatoId: item.contatoId || null }, ...itens], baixa.parcial ? 'Recebimento parcial anotado. O resto segue em aberto.' : 'Venda recebida. Entrou no caixa.')
  }}>
    <p>{item.nome} · previsto para {curta(item.data)}</p>
    <h2>{moeda(item.valor)}</h2>
    {item.recebido > 0 && <p>Você já recebeu {moeda(item.recebido)} de {moeda(item.total)}.</p>}
    <CamposBaixa falta={item.valor} recebe />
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

  if (tipo === 'saldo') {
    const bancos = doNegocio(itens).filter(i => i.tipo === 'banco')
    const semConta = doNegocio(itens).filter(i => ['entrada', 'saida'].includes(i.tipo) && !bancos.some(b => b.id === i.bancoId))
    const nasContas = bancos.length ? saldoEm({ ...empresa, gaveta: null }, itens, hoje) : 0
    const atual = empresa.gaveta ? saldoEm(empresa, itens, hoje) - nasContas : null
    return <Janela {...comum} titulo="Saldo de hoje" acao="Salvar" salvar={e => {
      const f = ler(e)
      const valor = saldoEmCentavos(f.valor)
      if (valor == null || Math.abs(valor) > LIMITE) return setErro('Digite o valor em reais, como 350,00. Use 0 se não houver e comece com o sinal de menos se estiver negativo.')
      // O que já foi anotado hoje, sem conta, está dentro do valor contado agora.
      const deHoje = semConta.filter(i => i.data === hoje).reduce((s, i) => s + (i.tipo === 'entrada' ? i.valor : -i.valor), 0)
      gravar({ gaveta: { valor: valor - deHoje, data: hoje } }, undefined, 'Saldo atualizado.')
    }}>
      {bancos.length > 0 && <p>Suas contas cadastradas somam {dinheiro(nasContas)} hoje.</p>}
      <CampoValor rotulo={bancos.length ? 'Dinheiro fora dessas contas' : 'Quanto a empresa tem hoje?'} name="valor" inputMode="text" required defaultValue={atual == null ? '' : decimal(atual)}
        ajuda={bancos.length ? 'Notas e moedas no caixa, ou conta que não está cadastrada aqui.' : 'Some o dinheiro em caixa e o que está nas contas da empresa.'} />
      <p>A partir de hoje, entradas e saídas sem conta escolhida mudam este valor. Nada é pedido ao seu banco.</p>
      <button type="button" className="fin-link" onClick={() => { fechar(); navegar('bancos') }}>{bancos.length ? 'Ver contas cadastradas' : 'Prefiro cadastrar as contas'}</button>
    </Janela>
  }

  if (tipo === 'origem') {
    const abrirRegistro = r => {
      const venda = empresa.receber.find(v => v.id === r.id)
      if (venda) return mudar({ tipo: 'receber', item: venda })
      const registro = itens.find(i => i.id === r.id)
      if (!registro) return setErro('Este lançamento é uma previsão e ainda não foi criado.')
      fechar()
      if (registro.cartaoId) navegar('cartoes')
      else abrir({ item: registro })
    }
    return <Janela {...comum} titulo={janela.titulo}>
      <p>De onde vem este aviso. Toque para abrir o lançamento.</p>
      <div className="em-origem">{[...janela.registros].sort((a, b) => a.data < b.data ? 1 : -1).slice(0, 60).map((r, n) => <button type="button" className="em-linha" key={r.id + n} onClick={() => abrirRegistro(r)}>
        <IconeRegistro item={{ categoria: 'Outros', ...itens.find(i => i.id === r.id), nome: r.nome }} /><span><b>{r.nome}</b><small>{curta(r.data)}</small></span><strong>{r.sentido === 'entrada' ? '+ ' : '− '}{dinheiro(r.valor)}</strong></button>)}</div>
      {janela.registros.length > 60 && <p>Mostrando os 60 mais recentes de {janela.registros.length}.</p>}
    </Janela>
  }

  // Exclusão: o que já entrou ou saiu do caixa continua no extrato, só perde a ligação.
  const { de } = janela
  return <Janela {...comum} titulo="Excluir cadastro?" perigo acao="Confirmar exclusão" salvar={e => {
    e.preventDefault()
    const fica = lista => lista.filter(i => i.id !== item.id)
    if (de === 'pessoa') return gravar({ equipe: fica(empresa.equipe), tarefas: empresa.tarefas.map(t => t.pessoaId === item.id ? { ...t, pessoaId: null } : t) }, itens.map(i => i.origem?.startsWith(item.id + ':') ? { ...i, origem: null } : i), 'Cadastro excluído.')
    if (de === 'tarefa') return gravar({ tarefas: fica(empresa.tarefas) }, undefined, 'Tarefa excluída.')
    if (de === 'receber') {
      anexos.apagarTodos()
      return gravar({ receber: fica(empresa.receber) }, itens.map(i => i.origem === item.id ? { ...i, origem: null, parcial: undefined, desconto: undefined } : i), 'Venda a receber excluída.')
    }
    gravar({ contatos: fica(empresa.contatos), receber: empresa.receber.map(r => r.contatoId === item.id ? { ...r, contatoId: null } : r) },
      itens.map(i => i.contatoId === item.id ? { ...i, contatoId: null } : i), 'Cadastro excluído.')
  }}>
    <p>Remover “{item.nome || item.titulo}”? {de === 'tarefa' ? 'O e-mail já enviado não é desfeito.' : de === 'receber' ? 'Ela sai da previsão do caixa.' : 'O que já está no caixa continua lá.'}</p>
  </Janela>
}
