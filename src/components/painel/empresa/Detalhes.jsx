// Campos que só a empresa usa, dentro das janelas de cadastro: baixa com valor diferente, detalhes e anexos.
import { useContext, useEffect, useRef, useState } from 'react'
import { PiDownloadSimple, PiPaperclip, PiTrash } from 'react-icons/pi'
import { CampoValor, Opcoes } from '../Campos'
import { ContextoDono } from '../produto'
import { decimal, moeda, valorEmCentavos } from '../regras/financas'
import { apagar, buscar, guardar, recusar, TIPOS } from '../regras/anexos'
import { baixar } from '../regras/planilha'

export function CamposBaixa({ falta, recebe }) {
  const [texto, setTexto] = useState(decimal(falta))
  const [resto, setResto] = useState('aberto')
  const valor = valorEmCentavos(texto)
  return <>
    <CampoValor rotulo={recebe ? 'Valor que entrou' : 'Valor pago'} name="valor" required value={texto} onChange={e => setTexto(e.target.value)} />
    {valor > 0 && valor < falta && <Opcoes legenda={'E os ' + moeda(falta - valor) + ' que faltam?'} nome="resto" valor={resto} mudar={setResto}
      opcoes={[['aberto', 'Seguem em aberto'], ['desconto', recebe ? 'Dei desconto' : 'Tive desconto']]} />}
    {valor > falta && <p>Os {moeda(valor - falta)} a mais ficam anotados como juros ou multa.</p>}
  </>
}

export function MaisDetalhes({ item, centros, natureza, competencia, rotuloMes = 'Mês a que pertence', anexos, children }) {
  const [tipo, setTipo] = useState(item?.natureza || '')
  const [mes, setMes] = useState(item?.competencia)
  const aberto = !!(item?.natureza || item?.centro || item?.competencia || item?.anexos?.length)
  return <details className="em-detalhes" open={aberto || undefined}><summary>Mais detalhes</summary><div>
    {children}
    {natureza && <Opcoes legenda="Este custo muda conforme você vende?" nome="natureza" valor={tipo} mudar={setTipo}
      opcoes={[['fixo', 'Fixo'], ['variavel', 'Variável'], ['', 'Não sei']]} />}
    <label>Centro de custo (opcional)<input name="centro" maxLength={40} autoComplete="off" list="centros-de-custo" defaultValue={item?.centro} placeholder="Ex. Loja, Delivery, Eventos" /></label>
    <datalist id="centros-de-custo">{centros.map(c => <option key={c} value={c} />)}</datalist>
    <label>{rotuloMes}<input type="month" name="competencia" pattern="\d{4}-\d{2}" placeholder="2026-12" value={mes ?? competencia} onChange={e => setMes(e.target.value)} />
      <small>Usado no lucro do mês. Não muda a data do pagamento.</small></label>
    {anexos.campo}
  </div></details>
}

// O arquivo é guardado ao escolher. Se a janela fechar sem salvar, ele é apagado.
export function useAnexos(iniciais = []) {
  const dono = useContext(ContextoDono)
  const [lista, setLista] = useState(iniciais)
  const [erro, setErro] = useState('')
  const novos = useRef([])
  const salvo = useRef(false)
  useEffect(() => () => {
    if (!salvo.current) for (const id of novos.current) apagar(dono, id).catch(() => {})
  }, [dono])

  async function escolher(e) {
    const arquivo = e.target.files[0]
    e.target.value = ''
    if (!arquivo) return
    const motivo = recusar(arquivo, lista.length)
    setErro(motivo)
    if (motivo) return
    const id = crypto.randomUUID()
    try {
      await guardar(dono, id, arquivo)
      novos.current.push(id)
      setLista(l => [...l, { id, nome: arquivo.name.slice(-80), tipo: arquivo.type }])
    } catch {
      setErro('Não foi possível guardar o arquivo neste aparelho.')
    }
  }
  async function abrir(a) {
    setErro('')
    try {
      const arquivo = await buscar(dono, a.id)
      if (!arquivo) return setErro('Este arquivo está no aparelho em que foi anexado.')
      baixar(arquivo, a.nome, a.tipo)
    } catch {
      setErro('Não foi possível abrir o arquivo neste aparelho.')
    }
  }
  const campo = <div className="em-anexos">
    <b>Nota ou recibo</b>
    {lista.map(a => <div key={a.id}><PiPaperclip aria-hidden="true" /><span>{a.nome}<small>{TIPOS[a.tipo]}</small></span>
      <button type="button" className="fin-link" aria-label={'Baixar ' + a.nome} onClick={() => abrir(a)}><PiDownloadSimple /></button>
      <button type="button" className="fin-link" aria-label={'Retirar ' + a.nome} onClick={() => setLista(lista.filter(i => i.id !== a.id))}><PiTrash /></button></div>)}
    <label className="em-arquivo"><PiPaperclip aria-hidden="true" />Anexar arquivo<input type="file" accept={Object.keys(TIPOS).join(',')} onChange={escolher} /></label>
    <small>PDF ou imagem de até 5 MB. Fica só neste aparelho, mesmo depois de sair da conta.</small>
    {erro && <p role="alert">{erro}</p>}
  </div>
  return {
    campo, extra: lista.length ? { anexos: lista } : {},
    confirmar() {
      salvo.current = true
      const ficam = new Set(lista.map(a => a.id))
      for (const id of [...iniciais.map(a => a.id), ...novos.current]) if (!ficam.has(id)) apagar(dono, id).catch(() => {})
    },
    apagarTodos() {
      salvo.current = true
      for (const a of iniciais) apagar(dono, a.id).catch(() => {})
    },
  }
}
