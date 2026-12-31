import { useSyncExternalStore } from 'react'
import { acompanhar, escolher, lerEscolha } from './cookies'
import './AvisoCookies.css'

const ler = () => lerEscolha()
const useEscolha = () => useSyncExternalStore(acompanhar, ler)

// Os dois botões têm o mesmo tamanho e o mesmo peso: recusar é tão fácil quanto aceitar.
const Botoes = ({ atual }) => <div className="ck-botoes">
  <button type="button" aria-pressed={atual && atual === 'recusou'} onClick={() => escolher('recusou')}>Recusar</button>
  <button type="button" aria-pressed={atual && atual === 'aceitou'} onClick={() => escolher('aceitou')}>Aceitar</button>
</div>

const Biscoito = () => <svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M33 4a28 28 0 1 0 27 30 9 9 0 0 1-11-9 9 9 0 0 1-10-10A9 9 0 0 1 33 4Z" fill="#d99a4e" stroke="#a8662a" strokeWidth="3" strokeLinejoin="round" />
  <g fill="#5b3216"><circle cx="21" cy="22" r="4.5" /><circle cx="34" cy="31" r="4" /><circle cx="18" cy="39" r="3.6" /><circle cx="33" cy="48" r="4.6" /><circle cx="47" cy="42" r="3.6" /></g>
  <g fill="#f0c283"><circle cx="28" cy="13" r="1.8" /><circle cx="25" cy="31" r="1.6" /><circle cx="43" cy="34" r="1.6" /><circle cx="24" cy="50" r="1.6" /></g>
</svg>

export function AvisoCookies() {
  if (useEscolha()) return null
  return <section className="ck-aviso" aria-labelledby="ck-titulo">
    <div className="ck-imagem"><img src="/img/mascote.webp" alt="" /><Biscoito /></div>
    <div>
      <h2 id="ck-titulo">Aceita um cookie, sócio?</h2>
      <p>Hoje usamos só o essencial para o site funcionar. Se um dia medirmos o uso para melhorar o app, podemos incluir você? <a href="/cookies">Ver Política de Cookies</a></p>
    </div>
    <Botoes />
  </section>
}

export function EscolhaCookies() {
  const atual = useEscolha()
  return <div className="ck-escolha">
    <p role="status">{atual ? <>Sua escolha para a medição de uso: <strong>{atual === 'aceitou' ? 'aceita' : 'recusada'}</strong>.</> : 'Você ainda não escolheu. A medição de uso continua desligada.'}</p>
    <Botoes atual={atual} />
  </div>
}
