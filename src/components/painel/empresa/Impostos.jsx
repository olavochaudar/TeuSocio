import { useState } from 'react'
import { PiArrowSquareOut, PiCheckCircle, PiReceipt } from 'react-icons/pi'
import { CampoValor, Opcoes } from '../Campos'
import { Resumo } from '../Resumo'
import { deslocar } from '../regras/dados'
import { decimal, valorEmCentavos } from '../regras/financas'
import { criarGuia, folhaMensal, impostoDoMes, vendas12, vendasDe, vendasDoAno } from '../regras/empresa'
import { atividades, atividadesMei, CONFERIDO, INICIO_CBS, meiLimite, reducoes, regimes } from '../regras/impostos'
import { nomeMes, porcento } from '../regras/texto'
import { Bloco, Nota, Topo } from './Pecas'

const explica = {
  IRPJ: 'Imposto de Renda da empresa', CSLL: 'Contribuição sobre o lucro', CBS: 'Novo imposto federal, no lugar de PIS e Cofins', IBS: 'Novo imposto de estado e município, ainda em teste',
  'CBS e IBS': 'Os dois impostos novos da reforma', 'INSS da empresa': 'Previdência sobre a folha, já dentro do DAS', INSS: 'Sua aposentadoria: 5% do salário mínimo', ICMS: 'Imposto estadual sobre produtos',
  'PIS e Cofins': 'Impostos federais que a CBS substitui em 2027',
  ISS: 'Imposto da prefeitura sobre serviços', IPI: 'Imposto sobre produto industrializado', PIS: 'Sai de cena quando a CBS começar', Cofins: 'Sai de cena quando a CBS começar',
}
const mudancas = [
  ['1º de janeiro de 2027', 'Tabelas novas do Simples, mínimo de R$ 1.743 e MEI com parcela fixa da reforma. O limite do MEI passa a R$ 110 mil por ano, se o Orçamento de 2027 confirmar.', 'O limite do MEI depende do Orçamento'],
  ['1º de março de 2027', 'CBS de 10,4% entra no lugar de PIS e Cofins, com IBS de 0,1%. Era para ser em janeiro; um acordo homologado no STF em 21/12/2026 adiou a cobrança.', 'O STF ainda vai julgar o acordo'],
  ['De 2029 a 2032', 'ICMS e ISS diminuem um pouco por ano, e o IBS cresce no lugar deles.'],
  ['2033', 'ICMS e ISS acabam. Ficam CBS e IBS.'],
]
const fontes = [
  ['LC 214/2025: CBS, IBS, Simples e MEI', 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm'],
  ['Senado: CBS de 2027', 'https://www12.senado.leg.br/noticias/materias/2026/12/09/senado-fixa-em-10-5-a-aliquota-de-referencia-da-cbs-novo-tributo-para-2027'],
  ['LC 238/2026: limite do MEI', 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp238.htm'],
  ['LC 239/2026: Lucro Presumido', 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp239.htm'],
  ['Decreto 13.219/2026: salário mínimo', 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/D13219.htm'],
  ['Adiamento para março, no STF', 'https://lefosse.com/noticias/alerta/stf-adia-cobranca-cbs-ibs-imposto-sel/'],
]

export function Impostos(props) {
  const { empresa, mes, setMes, hoje, oculto, setOculto } = props
  const [mudando, setMudando] = useState(false)
  const pronto = empresa.regime && empresa.atividade && !mudando
  return <>
    <Topo titulo="Impostos" {...{ mes, setMes, hoje, oculto, setOculto }} />
    {mes < '2027-01' && <p className="em-pe">Você está em {nomeMes(mes)} de {mes.slice(0, 4)}. <button type="button" className="fin-link" onClick={() => setMes('2027-01')}>Ver com as regras de 2027</button></p>}
    {pronto ? <Calculadora key={mes + empresa.regime + empresa.atividade} {...props} mudarRegime={() => setMudando(true)} /> : <Regime {...props} pronto={() => setMudando(false)} />}
    <Bloco titulo="O que muda nos impostos" className="em-mudancas">
      <ol>{mudancas.map(([quando, oque, aberto]) => <li key={quando}><b>{quando}</b><p>{oque}</p>{aberto && <span className="rg-prazo">{aberto}</span>}</li>)}</ol>
      <details className="em-tabela"><summary>De onde vêm as regras</summary>
        <p>Conferidas em {CONFERIDO}. Leis podem mudar depois dessa data.</p>
        <ul>{fontes.map(([nome, url]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{nome}<PiArrowSquareOut aria-hidden="true" /></a></li>)}</ul></details>
    </Bloco>
  </>
}

function Regime({ empresa, salvarEmpresa, pronto }) {
  const [regime, setRegime] = useState(empresa.regime)
  const [atividade, setAtividade] = useState(empresa.atividade)
  const [erro, setErro] = useState('')
  const opcoes = regime === 'mei' ? Object.entries(atividadesMei) : Object.entries(atividades).map(([k, a]) => [k, <span key={k}>{a.nome}<small>{a.detalhe}</small></span>])
  const valida = opcoes.some(([k]) => k === atividade) ? atividade : ''
  return <Bloco titulo="Como sua empresa paga imposto?" detalhe="Se não souber, está no cartão do CNPJ ou com seu contador">
    <form className="fin-form em-regime" onSubmit={e => {
      e.preventDefault()
      if (!regime || !valida) return setErro('Escolha o regime e a atividade.')
      const falha = salvarEmpresa({ ...empresa, regime, atividade: valida })
      if (falha) setErro(falha)
      else pronto()
    }}>
      <Opcoes legenda="Regime" nome="regime" modo="chips" valor={regime} mudar={setRegime} opcoes={Object.entries(regimes)} />
      {regime && <Opcoes legenda="O que a empresa faz" nome="atividade" modo="lista" valor={valida} mudar={setAtividade} opcoes={opcoes} />}
      <p>Empresas no Lucro Real têm um cálculo próprio, que ainda não está aqui.</p>
      {erro && <p role="alert">{erro}</p>}
      <button className="fin-btn">Calcular impostos</button>
    </form>
  </Bloco>
}

function Calculadora({ empresa, itens, mes, dinheiro, oculto, salvarEmpresa, navegar, mudarRegime }) {
  const { regime, atividade } = empresa
  const doMes = vendasDe(itens, mes)
  // Sem vendas anotadas, parte do último mês com vendas para a pessoa simular.
  const base = doMes ? mes : Array.from({ length: 6 }, (_, i) => deslocar(mes, -i - 1)).find(m => vendasDe(itens, m))
  const [f, setF] = useState(() => ({
    receita: decimal(base ? vendasDe(itens, base) : null), compras: '',
    receita12: decimal(empresa.receita12[mes] ?? (vendas12(itens, mes) || null)),
    folha12: decimal(empresa.folha12[mes] ?? (folhaMensal(empresa) * 12 || null)),
    local: String(empresa.local || '').replace('.', ','), reducao: String(empresa.reducao),
  }))
  const [erro, setErro] = useState('')
  const mudar = k => e => setF({ ...f, [k]: e.target.value })
  const campo = k => ({ value: f[k], onChange: mudar(k), 'aria-invalid': ruim(k) || undefined })
  const ler = texto => /^\s*(0(,0{1,2})?)?\s*$/.test(texto) ? 0 : valorEmCentavos(texto)
  const ruim = k => ler(f[k]) == null
  const taxa = Number(f.local.replace(',', '.') || 0)
  const localRuim = !(taxa >= 0 && taxa <= 25)
  const usados = regime === 'mei' ? [] : regime === 'simples' ? ['receita', 'receita12', ...(atividade === 'intelectual' ? ['folha12'] : [])] : ['receita', 'compras']
  const invalido = usados.some(ruim) || regime === 'presumido' && localRuim
  const numeros = { ...empresa, receita12: { ...empresa.receita12, [mes]: ler(f.receita12) ?? 0 }, folha12: { ...empresa.folha12, [mes]: ler(f.folha12) ?? 0 }, local: localRuim ? 0 : taxa, reducao: Number(f.reducao) }
  const r = impostoDoMes(numeros, itens, mes, { receita: ler(f.receita) ?? 0, compras: ler(f.compras) ?? 0 })
  const guia = itens.find(i => i.tipo === 'conta' && i.guia === mes)
  const comDas = regime !== 'presumido'
  const vence = '20 de ' + nomeMes(deslocar(mes, 1))
  const mudou = guia && !guia.pagas && guia.valor !== r.total
  function anotar() {
    const novos = guia ? itens.map(i => i.id === guia.id ? { ...i, valor: r.total } : i) : [criarGuia(r.total, mes), ...itens]
    setErro(salvarEmpresa(regime === 'simples' ? { ...empresa, receita12: numeros.receita12, folha12: numeros.folha12 } : empresa, novos, guia ? 'Valor atualizado nas contas a pagar.' : 'Anotado nas contas a pagar, para ' + vence + '.'))
  }
  const ano = Number(mes.slice(0, 4)), vendidoNoAno = vendasDoAno(itens, mes), limite = meiLimite(ano)
  const faltaFolha = r.anexo === 'V' ? Math.max(0, Math.ceil(r.receita12 * .28) - r.folha12) : 0
  return <>
    <Resumo dados={[[regime === 'mei' ? 'Boleto do mês (DAS)' : 'Imposto estimado do mês', invalido ? '—' : dinheiro(r.total)],
      regime !== 'mei' && ['Do que você vende', invalido ? '—' : porcento(r.efetiva)], comDas ? ['Vence em', vence] : ['Regime', 'Presumido']]} />
    <p className="em-pe">{regimes[regime]} · {regime === 'mei' ? atividadesMei[atividade] : atividades[atividade].nome} <button type="button" className="fin-link" onClick={mudarRegime}>Trocar</button></p>
    <div className="em-duas">
      {regime === 'mei' ? <Bloco titulo={'Limite de vendas em ' + ano}>
        <div className="em-limite"><strong>{dinheiro(vendidoNoAno)}</strong><small>de {dinheiro(limite)} vendidos até {nomeMes(mes)}</small>
          {!oculto && <progress aria-label="Parte do limite usada" max={limite} value={Math.min(vendidoNoAno, limite)} data-perto={vendidoNoAno > limite * .8 || undefined} />}</div>
        {vendidoNoAno > limite ? <Nota alerta>As vendas anotadas passaram do limite do MEI. Fale com um contador para mudar de regime.</Nota>
          : vendidoNoAno > limite * .8 && <Nota alerta>Você já usou mais de 80% do limite do ano.</Nota>}
        {ano === 2027 && <Nota>O limite de R$ 110 mil está na lei, mas só vale se o Orçamento de 2027 confirmar. Até lá, conte com R$ 81 mil para não ter surpresa.</Nota>}
        <p>Empresa aberta no meio do ano tem limite proporcional aos meses.</p>
      </Bloco> : <Bloco titulo="Calculadora" detalhe="Mude os números e veja o resultado na hora">
        <div className="fin-form em-calculo">
          <CampoValor rotulo="Vendas do mês" {...campo('receita')} ajuda={doMes ? 'Preenchido com as vendas anotadas.' : base ? 'Sem vendas em ' + nomeMes(mes) + ': usamos as de ' + nomeMes(base) + '.' : 'Quanto a empresa vendeu, sem descontar nada.'} />
          {regime === 'simples' && <CampoValor rotulo="Vendas dos 12 meses anteriores" {...campo('receita12')} ajuda="Define a faixa do Simples. Confira: o app só soma as entradas que você anotou em Vendas." />}
          {regime === 'simples' && atividade === 'intelectual' && <CampoValor rotulo="Folha dos últimos 12 meses" {...campo('folha12')} ajuda="Salários, pró-labore e encargos. Se passar de 28% das vendas, o imposto cai." />}
          {regime === 'presumido' && <>
            {mes >= INICIO_CBS && <CampoValor rotulo="Compras com nota no mês" {...campo('compras')} ajuda="Sem a CBS e o IBS. Compras com nota descontam a CBS que você paga." />}
            <label>{atividades[atividade].consumo} médio, em % das vendas<input inputMode="decimal" maxLength={5} placeholder="Ex. 3" value={f.local} onChange={mudar('local')} aria-invalid={localRuim || undefined} />
              <small>{atividades[atividade].consumo === 'ISS' ? 'Cada cidade define o seu, de 2% a 5%.' : 'Muda por estado e produto. Vazio, fica fora da conta.'}</small></label>
            {mes >= INICIO_CBS && <label>Desconto na CBS e no IBS<select value={f.reducao} onChange={mudar('reducao')}>{Object.entries(reducoes).map(([k, nome]) => <option key={k} value={k}>{nome}</option>)}</select></label>}
          </>}
          {invalido && <p role="alert">Confira os números. Use valores como 12.500,00 e porcentagem de 0 a 25.</p>}
        </div>
      </Bloco>}
      <Bloco titulo="Para onde vai" detalhe={regime === 'simples' && !invalido ? 'Anexo ' + r.anexo + ', faixa ' + r.faixa + ' de 6' : undefined}>
        {!invalido && r.partes.map(([nome, valor]) => <div className="em-parte" key={nome}>
          <span><b>{nome}</b><small>{explica[nome]}</small></span><strong>{dinheiro(valor)}</strong>
          {!oculto && <progress aria-hidden="true" max={r.total} value={valor} />}</div>)}
        {!invalido && !r.total && <p className="fin-vazio">Informe as vendas do mês para calcular.</p>}
        {comDas && !invalido && r.total > 0 && (guia
          ? <p className="em-feito"><PiCheckCircle aria-hidden="true" /><span>{guia.pagas ? 'Pagamento já anotado.' : mudou ? 'Nas contas a pagar está ' + dinheiro(guia.valor) + '.' : 'Já está nas contas a pagar.'}</span>{mudou ? <button type="button" className="fin-link" onClick={anotar}>Atualizar valor</button> : <button type="button" className="fin-link" onClick={() => navegar('fornecedores')}>Ver contas</button>}</p>
          : <button type="button" className="rg-acao" onClick={anotar}><PiReceipt aria-hidden="true" />Anotar nas contas a pagar</button>)}
        {erro && <p role="alert">{erro}</p>}
      </Bloco>
    </div>
    {regime === 'simples' && r.fora && <Nota alerta>As vendas passaram de R$ 4,8 milhões em 12 meses, o limite do Simples. O valor acima não serve para sua empresa.</Nota>}
    {regime === 'simples' && !r.fora && r.foraDoDas && <Nota alerta>Acima de R$ 3,6 milhões em 12 meses, ICMS e ISS são pagos fora do Simples e não estão nesta conta.</Nota>}
    {faltaFolha > 0 && !invalido && r.receita12 > 0 && <Nota>Com mais {dinheiro(Math.ceil(faltaFolha / 12))} por mês de folha ou pró-labore, a empresa chegaria a 28% e passaria para o Anexo III, com alíquota menor. Veja com seu contador se compensa.</Nota>}
    {regime === 'simples' && atividade === 'obras' && <Nota>Nessas atividades o INSS da empresa é pago à parte. Ele aparece em Funcionários.</Nota>}
    {regime === 'presumido' && <Nota>IRPJ e CSLL são pagos por trimestre; aqui aparece a parte de cada mês. A CBS e o IBS são somados ao preço na nota. O INSS da folha fica em Funcionários.</Nota>}
    {comDas && mes >= '2027-01' && mes < INICIO_CBS && <Nota>{regime === 'mei' ? 'A cobrança da CBS e do IBS foi adiada para março. Falta a orientação oficial sobre o R$ 1,00 deles em janeiro e fevereiro; aqui ele está incluído.'
      : 'A cobrança da CBS foi adiada para março. Em janeiro e fevereiro essa fatia pode aparecer na guia como PIS e Cofins. Falta a orientação oficial para o Simples.'}</Nota>}
    <Nota>É uma estimativa para você se planejar. O valor certo sai na guia oficial ou com seu contador.{ano > 2027 ? ' Para anos depois de 2027, os números usam as regras de 2027.' : ''}</Nota>
  </>
}
