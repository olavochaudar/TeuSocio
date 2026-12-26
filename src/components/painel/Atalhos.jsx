import './estilos/Atalhos.css'

// Fileira de botões redondos com o nome embaixo. Cada item: [nome, ícone, ação, aviso].
export function Atalhos({ rotulo, itens, celular }) {
  return <div className="at" role="group" aria-label={rotulo} data-celular={celular || undefined}>
    {itens.filter(Boolean).map(([nome, Icone, acao, aviso]) =>
      <button type="button" key={nome} onClick={acao} aria-label={aviso ? nome + ', ' + aviso : undefined}>
        <i aria-hidden="true"><Icone />{aviso > 0 && <b>{aviso}</b>}</i><span>{nome}</span>
      </button>)}
  </div>
}
