import { useContext, useEffect, useRef } from 'react'
import { PiX } from 'react-icons/pi'
import { ContextoProduto } from './produto'
import { categoriasDe } from './regras/produtos'
import { IconeCategoria } from './Icones'
import { Marca } from './Marca'

// Janela padrão dos cadastros: título, conteúdo, aviso de erro e botão no rodapé.
export function Janela({ titulo, fechar, salvar, erro, acao, perigo, children }) {
  const dialogo = useRef(null)
  useEffect(() => {
    const el = dialogo.current
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog className="fin-modal" ref={dialogo} onCancel={fechar} aria-labelledby="titulo-janela">
    <form className="fin-form" onSubmit={salvar}>
      <div className="fin-row"><h2 id="titulo-janela">{titulo}</h2>
        <button type="button" className="cp-fechar" aria-label="Fechar" onClick={fechar}><PiX /></button></div>
      {children}
      <div className="cp-rodape">
        {erro && <p role="alert">{erro}</p>}
        {acao && <button className={perigo ? 'fin-btn fin-perigo' : 'fin-btn'}>{acao}</button>}
      </div>
    </form>
  </dialog>
}

// Escolha única com botões. Por baixo são radios: funciona com teclado e leitor de tela.
export function Opcoes({ legenda, nome, opcoes, valor, mudar, modo = 'faixa', ...campo }) {
  return <fieldset className={'cp-opcoes cp-' + modo} disabled={campo.disabled}>
    <legend>{legenda}</legend>
    <div>{opcoes.map(([id, texto, icone]) => <label key={id}>
      <input type="radio" name={nome} value={id} checked={valor === id} required={campo.required} onChange={() => mudar(id)} />
      {icone}<span>{texto}</span>
    </label>)}</div>
  </fieldset>
}

export function EscolhaCategoria({ valor, mudar }) {
  const categorias = categoriasDe(useContext(ContextoProduto), valor)
  return <Opcoes legenda="Categoria" nome="categoria" modo="grade" valor={valor} mudar={mudar}
    opcoes={categorias.map(c => [c, c, <IconeCategoria key={c} categoria={c} />])} />
}

export function EscolhaMarca({ legenda, nome, lista, valor, mudar, required }) {
  return <Opcoes legenda={legenda} nome={nome} modo="grade" valor={valor} mudar={mudar} required={required}
    opcoes={lista.map(([id, texto]) => [id, texto, <Marca key={id} id={id} />])} />
}

export function CampoValor({ rotulo, ajuda, ...campo }) {
  return <label className="cp-valor">{rotulo}
    <span><b aria-hidden="true">R$</b><input inputMode="decimal" maxLength={20} placeholder="0,00" autoComplete="off" {...campo} /></span>
    {ajuda && <small>{ajuda}</small>}
  </label>
}
