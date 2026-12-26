import { useMemo, useState } from 'react'
import { PiMagicWand, PiPause, PiPencilSimple, PiPlay, PiPlus, PiRepeat, PiTag, PiTrash } from 'react-icons/pi'
import { CampoValor, EscolhaCategoria, Janela, Opcoes } from './Campos'
import { IconeCategoria, IconeRegistro } from './Icones'
import { areas, curta } from './regras/dados'
import { decimal, moeda, valorEmCentavos } from './regras/financas'
import { categorizar, organizar, retomar, sugestoes, vazio } from './regras/automatico'
import './estilos/Automatico.css'

const verbos = { saida: 'Saída', entrada: 'Entrada', conta: 'Conta a pagar' }

export function Automatico({ itens, todos, automatico = vazio, salvarAutomatico, hoje, filtro, oculto }) {
  const [janela, abrir] = useState(null)
  const [aviso, setAviso] = useState('')
  const mostrar = v => oculto ? '••••' : moeda(v)
  const { fixos, palavras } = automatico
  const visiveis = fixos.filter(f => filtro === 'todos' || f.area === filtro)
  const ideias = useMemo(() => sugestoes(itens, fixos, hoje).slice(0, 4), [itens, fixos, hoje])
  const arrumar = useMemo(() => organizar(todos, palavras), [todos, palavras])
  const mudar = (campos, novosItens) => {
    const erro = salvarAutomatico({ ...automatico, ...campos }, novosItens)
    setAviso(erro)
    if (!erro) abrir(null)
    return erro
  }
  const trocar = fixo => mudar({ fixos: fixos.map(f => f.id === fixo.id ? fixo : f) })

  return <div className="au">
    <header className="au-topo">
      <div>
        <h1>Automático</h1>
        <p>Você define as regras uma vez e o app faz os registros. Funciona sem IA e não movimenta dinheiro de verdade.</p>
        <button className="fin-btn" onClick={() => abrir({ modo: 'fixo' })}><PiPlus /> Novo registro automático</button>
      </div>
      <img src="/img/mascote.webp" alt="" width="360" height="479" />
    </header>
    {aviso && <p role="alert">{aviso}</p>}

    {ideias.length > 0 && <section className="fin-card">
      <h2><PiMagicWand /> Percebemos que se repete</h2>
      <p>Mesmo nome e mesmo valor em dois meses seguidos. Quer deixar no automático?</p>
      {ideias.map(i => <div className="au-linha" key={i.tipo + i.area + i.nome + i.valor}>
        <IconeRegistro item={i} />
        <div><b>{i.nome}</b><small>{mostrar(i.valor)} · todo dia {i.dia}</small></div>
        <button className="fin-link" aria-label={'Automatizar ' + i.nome} onClick={() => abrir({ modo: 'fixo', base: i })}>Automatizar</button>
      </div>)}
    </section>}

    <section className="fin-card">
      <h2><PiRepeat /> Todo mês</h2>
      <p>Salário, aluguel, assinaturas. Entradas e saídas entram no dia marcado, quando você abre o app. Contas a pagar aparecem 30 dias antes.</p>
      {!visiveis.length && <p className="au-vazio">Nenhum registro automático por enquanto.</p>}
      {visiveis.map(f => <div className="au-linha" key={f.id} data-pausado={f.pausado || undefined}>
        <IconeRegistro item={f} />
        <div><b>{f.nome}</b><small>{verbos[f.tipo]} · {areas[f.area]} · {f.pausado ? 'Pausado' : 'Próximo em ' + curta(f.proxima)}</small></div>
        <b>{f.tipo === 'entrada' ? '+' : '−'} {mostrar(f.valor)}</b>
        <div className="fin-acoes">
          <button aria-label={(f.pausado ? 'Retomar ' : 'Pausar ') + f.nome}
            onClick={() => trocar(f.pausado ? retomar(f, hoje) : { ...f, pausado: true })}>{f.pausado ? <PiPlay /> : <PiPause />}</button>
          <button aria-label={'Editar ' + f.nome} onClick={() => abrir({ modo: 'fixo', item: f })}><PiPencilSimple /></button>
          <button aria-label={'Excluir ' + f.nome} onClick={() => abrir({ modo: 'excluir', item: f })}><PiTrash /></button>
        </div>
      </div>)}
    </section>

    <section className="fin-card">
      <div className="fin-row"><h2><PiTag /> Categoria pelo nome</h2>
        <button className="fin-link" onClick={() => abrir({ modo: 'palavra' })}><PiPlus /> Nova palavra</button></div>
      <p>Quando o nome tiver a palavra, o app já escolhe a categoria. Vale no cadastro e ao importar o extrato.</p>
      {!palavras.length && <p className="au-vazio">Ex.: “padaria do Zé” vai para Alimentação.</p>}
      {palavras.map(p => <div className="au-linha" key={p.id}>
        <IconeCategoria categoria={p.categoria} />
        <div><b>{p.termo}</b><small>{p.categoria}</small></div>
        <button aria-label={'Excluir palavra ' + p.termo} onClick={() => mudar({ palavras: palavras.filter(x => x.id !== p.id) })}><PiTrash /></button>
      </div>)}
      {arrumar.total > 0 && <div className="au-arrumar">
        <p>{arrumar.total === 1 ? '1 registro está' : arrumar.total + ' registros estão'} em Outros e já {arrumar.total === 1 ? 'tem' : 'têm'} categoria conhecida.</p>
        <button className="fin-btn" onClick={() => mudar({}, arrumar.itens)}>Organizar agora</button>
      </div>}
    </section>
    {janela && <Regra key={janela.item?.id || janela.modo} {...{ janela, automatico, mudar, hoje, filtro }} fechar={() => abrir(null)} />}
  </div>
}

function Regra({ janela, automatico, mudar, hoje, filtro, fechar }) {
  const { modo, item } = janela
  const base = item || janela.base
  const { fixos, palavras } = automatico
  const [erro, setErro] = useState('')
  const [tipo, setTipo] = useState(base?.tipo || 'saida')
  const [area, setArea] = useState(base?.area || (filtro === 'negocio' ? 'negocio' : 'pessoal'))
  const [categoria, setCategoria] = useState(base?.categoria || 'Outros')
  const [escolheu, setEscolheu] = useState(!!base)

  function salvar(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if (modo === 'excluir') return setErro(mudar({ fixos: fixos.filter(x => x.id !== item.id) }))
    if (modo === 'palavra') {
      const termo = f.termo.trim()
      if (termo.length < 2) return setErro('Use uma palavra com pelo menos 2 letras.')
      if (palavras.some(p => p.termo.toLowerCase() === termo.toLowerCase())) return setErro('Essa palavra já tem uma regra.')
      return setErro(mudar({ palavras: [{ id: crypto.randomUUID(), termo, categoria }, ...palavras] }))
    }
    const nome = f.nome.trim()
    const valor = valorEmCentavos(f.valor)
    if (!nome) return setErro('Informe um nome.')
    if (!valor || valor > 99999999999) return setErro('Digite um valor positivo em reais, como 125,50.')
    if (f.proxima < hoje && f.proxima !== item?.proxima) return setErro('Escolha hoje ou uma data futura para começar.')
    // Se a data não mudou, mantém o dia de referência (31 continua 31 depois de fevereiro).
    const dia = base && f.proxima === base.proxima ? base.dia : Number(f.proxima.slice(8))
    const fixo = { ...item, id: item?.id || crypto.randomUUID(), tipo, nome, valor, categoria, area, dia, proxima: f.proxima }
    setErro(mudar({ fixos: item ? fixos.map(x => x.id === item.id ? fixo : x) : [fixo, ...fixos] }))
  }

  if (modo === 'excluir') return <Janela titulo="Excluir automático?" fechar={fechar} salvar={salvar} erro={erro} perigo acao="Confirmar exclusão">
    <p>“{item.nome}” deixa de ser criado todo mês. Os registros que já existem continuam no extrato.</p>
  </Janela>
  if (modo === 'palavra') return <Janela titulo="Nova palavra" fechar={fechar} salvar={salvar} erro={erro} acao="Salvar palavra">
    <label>Quando o nome tiver<input name="termo" required maxLength={40} placeholder="Ex. padaria do Zé" autoComplete="off" /></label>
    <EscolhaCategoria valor={categoria} mudar={setCategoria} />
  </Janela>
  return <Janela titulo={item ? 'Editar automático' : 'Novo automático'} fechar={fechar} salvar={salvar} erro={erro} acao="Salvar automático">
    <Opcoes legenda="O que criar todo mês?" nome="tipo" valor={tipo} mudar={setTipo} opcoes={Object.entries(verbos)} />
    <CampoValor rotulo="Valor" name="valor" required defaultValue={decimal(base?.valor)} />
    <label>Nome<input name="nome" required maxLength={65} defaultValue={base?.nome} placeholder="Ex. Aluguel" autoComplete="off"
      onChange={e => { if (!escolheu) setCategoria(categorizar(e.target.value, palavras)) }} /></label>
    <EscolhaCategoria valor={categoria} mudar={c => { setEscolheu(true); setCategoria(c) }} />
    <label>{item ? 'Próxima data' : 'Começar em'}<input type="date" name="proxima" required max="2200-12-31" defaultValue={base?.proxima || hoje} />
      <small>Depois repete no mesmo dia de cada mês.</small></label>
    <Opcoes legenda="Área" nome="area" valor={area} mudar={setArea} opcoes={Object.entries(areas)} />
  </Janela>
}
