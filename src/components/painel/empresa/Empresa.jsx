// Área da empresa: um sistema de gestão simples por cima dos mesmos registros do painel.
import { useState } from 'react'
import { PiArrowDownLeft, PiArrowUpRight, PiArrowsLeftRightFill, PiAddressBookFill, PiCaretRight, PiHandCoins, PiPercentFill, PiReceipt, PiTruckFill, PiUsersThreeFill, PiWarningCircleFill } from 'react-icons/pi'
import { Atalhos } from '../Atalhos'
import { Selo } from '../Icones'
import { Resumo } from '../Resumo'
import { moeda } from '../regras/financas'
import { aPagar, aReceber, comExemplo, comImpostos, custoEquipe, deFornecedor, doNegocio, ehExemplo, impostoDoMes, lerEmpresa, pagoNaFolha, resultado, semExemplo } from '../regras/empresa'
import { regimes } from '../regras/impostos'
import { projetar } from '../regras/fluxo'
import { ultimoPagamento } from '../regras/motor'
import { curta } from '../regras/dados'
import { comTarefas } from '../../../acesso/recursos'
import { Central } from './Central'
import { ConviteBanco } from '../Conectadas'
import { Caixa } from './Caixa'
import { Compromissos } from './Compromissos'
import { Contatos } from './Contatos'
import { Equipe } from './Equipe'
import { Impostos } from './Impostos'
import { Janelas } from './Janelas'
import { Tarefas } from './Tarefas'
import { ContaEmail } from './ContaEmail'
import { useCorreio } from './useCorreio'
import { Relatorio } from './Relatorio'
import { nomeMes, plural } from '../regras/texto'
import { Bloco, Topo } from './Pecas'
import '../estilos/Empresa.css'

export function Empresa({ area, dados, salvarDados, previa, perfil, todos, hoje, mes, setMes, oculto, setOculto, navegar, abrir, banco, automatico, conferir, fonteCorreio, atualizarTarefas }) {
  const [janela, setJanela] = useState(null)
  const empresa = lerEmpresa(dados)
  const correio = useCorreio(fonteCorreio, area === 'delegadas' || janela?.tipo === 'tarefa', atualizarTarefas)
  const dinheiro = n => oculto ? '••••' : moeda(n)
  const salvarEmpresa = (nova, itens = dados.itens, texto) => salvarDados({ ...dados, itens, empresa: nova }, texto)
  // O Editor do painel cuida de entradas, saídas e contas; aqui elas já nascem na área da empresa.
  const registrar = (tipo, extra) => abrir({ tipo, area: 'negocio', atalho: undefined, ...extra })
  // Retira só a última baixa: recebimentos parciais anteriores continuam valendo.
  const desfazer = (origem, texto) => { const ultima = ultimoPagamento({ id: origem }, dados.itens); return salvarEmpresa(empresa, dados.itens.filter(i => i !== ultima), texto) }
  const props = { empresa, itens: todos, fixos: automatico.fixos, conferir, hoje, mes, setMes, oculto, setOculto, dinheiro, navegar, abrir, registrar, salvarEmpresa, desfazer, setJanela, correio }
  const Tela = { caixa: Caixa, ...(comImpostos && { impostos: Impostos }), equipe: Equipe, ...(comTarefas && { delegadas: Tarefas }), clientes: Contatos, fornecedores: Contatos, contas: Compromissos, relatorios: Relatorio, alertas: Central }[area]
  return <div className="em">
    {Tela ? <Tela key={area} {...props} area={area} /> : <Visao {...props} {...{ perfil, previa, dados, salvarDados, banco }} />}
    {janela?.tipo === 'conta-email' ? <ContaEmail correio={correio} fechar={() => setJanela(null)} /> : janela && <Janelas key={janela.tipo + (janela.item?.id || '')} {...{ janela, empresa, hoje, mes, salvarEmpresa, abrir, navegar, dinheiro, correio, perfil }} itens={dados.itens} mudar={setJanela} fechar={() => setJanela(null)} />}
  </div>
}

function Visao({ empresa, itens, fixos, hoje, mes, setMes, oculto, setOculto, dinheiro, navegar, registrar, setJanela, perfil, previa, dados, salvarDados, banco }) {
  const r = resultado(itens, mes, hoje)
  const prev = projetar(empresa, itens, hoje, 30, fixos)
  const imposto = comImpostos && impostoDoMes(empresa, itens, mes)
  const receber = aReceber(empresa, itens, hoje).filter(i => !i.recebida)
  const contas = aPagar(itens, hoje)
  const semNada = !doNegocio(itens).length && !empresa.equipe.length && !empresa.contatos.length && !empresa.receber.length
  const temExemplo = dados.itens.some(ehExemplo) || [...empresa.equipe, ...empresa.contatos, ...empresa.receber].some(ehExemplo)
  const total = lista => lista.reduce((s, i) => s + i.valor, 0)
  const clientes = empresa.contatos.filter(c => c.tipo === 'cliente').length
  const fornecedores = empresa.contatos.length - clientes

  // Só o que pede uma ação agora, do mais urgente para o menos.
  const contasAtrasadas = contas.filter(p => p.atrasada)
  const vendasAtrasadas = receber.filter(i => i.atrasada)
  const dia = Number(hoje.slice(8))
  const semPagar = empresa.equipe.filter(p => p.dia <= dia && p.inicio.slice(0, 7) < hoje.slice(0, 7) && !pagoNaFolha(p, hoje.slice(0, 7), itens))
  const avisos = [
    prev.falta && [prev.saldo < 0 ? 'O saldo está negativo' : 'Pode faltar dinheiro em ' + curta(prev.falta.data).replace(/\.$/, ''), 'Menor saldo previsto: ' + dinheiro(prev.menor.saldo), 'rosa', () => navegar('alertas')],
    !prev.conhecido && doNegocio(itens).length > 0 && ['Diga quanto a empresa tem hoje', 'Com o saldo, o app avisa antes de faltar dinheiro', 'azul', () => setJanela({ tipo: 'saldo' })],
    contasAtrasadas.length > 0 && ['Contas em atraso', plural(contasAtrasadas.length, 'conta soma ', 'contas somam ') + dinheiro(total(contasAtrasadas)), 'rosa', () => navegar('contas')],
    vendasAtrasadas.length > 0 && ['Clientes em atraso', plural(vendasAtrasadas.length, 'venda soma ', 'vendas somam ') + dinheiro(total(vendasAtrasadas)), 'ambar', () => navegar('clientes')],
    semPagar.length > 0 && ['Equipe sem pagamento anotado', semPagar.map(p => p.nome.split(' ')[0]).slice(0, 3).join(', ') + (semPagar.length > 3 ? ' e mais ' + (semPagar.length - 3) : '') + ', em ' + nomeMes(hoje.slice(0, 7)), 'ambar', () => navegar('equipe')],
    comImpostos && !empresa.regime && ['Diga como sua empresa paga imposto', 'Leva um minuto e libera a estimativa do mês', 'azul', () => navegar('impostos')],
  ].filter(Boolean)

  const areas = [
    ['caixa', 'Fluxo de caixa', PiArrowsLeftRightFill, 'verde', prev.conhecido ? 'Saldo previsto em 30 dias' : 'Variação prevista em 30 dias', dinheiro(prev.final)],
    comImpostos && ['impostos', 'Impostos', PiPercentFill, 'rosa', imposto ? regimes[empresa.regime] + ', estimativa de ' + nomeMes(mes) : 'Escolha o regime para calcular', imposto && dinheiro(imposto.total)],
    ['equipe', 'Funcionários', PiUsersThreeFill, 'azul', empresa.equipe.length ? plural(empresa.equipe.length, 'pessoa', 'pessoas') + ', custo por mês' : 'Cadastre sua equipe', empresa.equipe.length > 0 && dinheiro(custoEquipe(empresa))],
    ['clientes', 'Clientes', PiAddressBookFill, 'verde', clientes ? plural(clientes, 'cadastrado', 'cadastrados') + ', a receber' : 'Vendas a receber ficam aqui', (clientes || receber.length) > 0 && dinheiro(total(receber))],
    ['fornecedores', 'Fornecedores', PiTruckFill, 'ambar', fornecedores ? plural(fornecedores, 'cadastrado', 'cadastrados') + ', a pagar' : 'Cadastre de quem você compra', fornecedores > 0 && dinheiro(total(deFornecedor(contas, empresa, itens)))],
  ].filter(Boolean)
  return <>
    <Topo titulo={perfil.empresa?.trim() || 'Minha empresa'} {...{ mes, setMes, hoje, oculto, setOculto }} />
    <Resumo dados={[['Saldo de ' + nomeMes(mes), dinheiro(r.saldo), r.saldo < 0 && 'atraso'], ['Entradas', dinheiro(r.entradas)], ['Saídas', dinheiro(r.saidas)]]} />
    <Atalhos rotulo="Registrar na empresa" itens={[
      ['Entrada', PiArrowDownLeft, () => registrar('entrada')], ['Saída', PiArrowUpRight, () => registrar('saida')],
      ['A receber', PiHandCoins, () => setJanela({ tipo: 'receber' })], ['A pagar', PiReceipt, () => registrar('conta')],
    ]} />
    {semNada && previa && <Bloco className="em-exemplo"><div><h2>Quer ver a área cheia?</h2><p>Preencha com uma confeitaria fictícia. Seus registros não mudam e você pode retirar o exemplo depois.</p></div>
      <button type="button" className="fin-btn" onClick={() => salvarDados(comExemplo(dados, hoje), 'Exemplo fictício incluído.')}>Usar exemplo fictício</button></Bloco>}
    <ConviteBanco banco={banco} resumo={() => navegar('bancos')} />
    <div className="em-duas">
      {avisos.length > 0 && <Bloco titulo="Precisa de você">
        {avisos.map(([nome, detalhe, tom, ir]) => <button type="button" className="em-linha" key={nome} onClick={ir}>
          <Selo icone={PiWarningCircleFill} tom={tom} /><span><b>{nome}</b><small>{detalhe}</small></span><i /><PiCaretRight aria-hidden="true" /></button>)}
      </Bloco>}
      <Bloco titulo="Sua empresa">
        {areas.map(([id, nome, Icone, tom, detalhe, valor]) => <button type="button" className="em-linha" key={id} onClick={() => navegar(id)}>
          <Selo icone={Icone} tom={tom} /><span><b>{nome}</b><small>{detalhe}</small></span><strong>{valor}</strong><PiCaretRight aria-hidden="true" /></button>)}
      </Bloco>
    </div>
    {previa && !semNada && !temExemplo && <p className="em-pe">Quer testar com mais dados? <button type="button" className="fin-link" onClick={() => salvarDados(comExemplo(dados, hoje), 'Exemplo fictício incluído.')}>Incluir exemplo fictício</button></p>}
    {temExemplo && <p className="em-pe">Há dados fictícios de exemplo aqui. <button type="button" className="fin-link" onClick={() => salvarDados(semExemplo(dados), 'Exemplo retirado.')}>Retirar exemplo</button></p>}
  </>
}
