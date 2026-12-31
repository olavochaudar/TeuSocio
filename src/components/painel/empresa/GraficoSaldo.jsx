// Saldo dia a dia. O controle por cima do desenho serve para mouse, toque, teclado e leitor de tela.
import { useState } from 'react'
import { curta } from '../regras/dados'
import { Vazio } from './Pecas'

const L = 600, A = 180
export function GraficoSaldo({ series, oculto, dinheiro, conhecido }) {
  const [dia, setDia] = useState(null)
  const base = series[0].pontos
  const n = Math.min(dia ?? base.length - 1, base.length - 1)
  if (oculto) return <Vazio>Valores ocultos.</Vazio>
  const todos = series.flatMap(s => s.pontos.map(p => p.saldo))
  const max = Math.max(0, ...todos), min = Math.min(0, ...todos), faixa = max - min || 1
  const x = i => i / (base.length - 1) * L, y = v => 8 + (max - v) / faixa * (A - 16)
  const linha = pontos => pontos.map((p, i) => (i ? 'H' + x(i) + 'V' : 'M0 ') + y(p.saldo)).join('')
  const visto = base[n]
  const texto = curta(visto.data) + ': ' + series.map(s => (series.length > 1 ? s.nome + ' ' : '') + dinheiro(s.pontos[n].saldo)).join(', ')
  return <div className="em-saldo">
    <div className="em-legenda">{series.map(s => <span key={s.nome} data-serie={s.serie}>{s.nome} <b>{dinheiro(s.pontos[n].saldo)}</b></span>)}<small>{curta(visto.data)}</small></div>
    <div className="em-linha-tempo">
      <svg viewBox={`0 0 ${L} ${A}`} preserveAspectRatio="none" aria-hidden="true">
        {min < 0 && <rect x="0" width={L} y={y(0)} height={A - y(0)} className="em-negativo" />}
        <line x1="0" x2={L} y1={y(0)} y2={y(0)} className="em-zero" />
        {series.length === 1 && <path d={linha(base) + 'V' + y(0) + 'H0Z'} className="em-area" />}
        {series.map(s => <path key={s.nome} d={linha(s.pontos)} data-serie={s.serie} className="em-traco" />)}
        <line x1={x(n)} x2={x(n)} y1="0" y2={A} className="em-mira" />
      </svg>
      {series.map(s => <i key={s.nome} data-serie={s.serie} style={{ left: x(n) / L * 100 + '%', top: y(s.pontos[n].saldo) / A * 100 + '%' }} />)}
      <input type="range" min="0" max={base.length - 1} value={n} aria-label="Escolher o dia" aria-valuetext={texto} onChange={e => setDia(Number(e.target.value))}
        onPointerMove={e => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); setDia(Math.max(0, Math.min(base.length - 1, Math.round((e.clientX - r.left) / r.width * (base.length - 1))))) }}
        onPointerLeave={() => setDia(null)} />
    </div>
    <div className="em-eixo"><span>Hoje</span><span>{curta(base.at(-1).data)}</span></div>
    {!conhecido && <small>Sem saldo informado, a linha começa em zero e mostra só a variação.</small>}
  </div>
}
