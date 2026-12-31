// Seis caixas com um campo só por trás: digitar, colar e a sugestão do teclado preenchem todas.
// No 6º número a conferência começa sozinha.
import { useEffect, useRef, useState } from 'react'
import { PiCheckBold } from 'react-icons/pi'
import { avisoAuth } from '../../auth'
import { segurar, soltar, soNumeros, TAMANHO } from '../../acesso/codigo'
import './CampoCodigo.css'

const ERRADO = ['mfa_verification_failed', 'codigo_invalido']
const TREMOR = 600
const CHECK = 1000

// `conferir` recebe o código e falha se ele não servir. `pronto` roda depois do check.
// `children` recebe se a tela está ocupada, para travar o que estiver em volta.
export function CampoCodigo({ id, rotulo, conferir, pronto, travado = false, foco = false, children }) {
  const [codigo, setCodigo] = useState('')
  const [estado, setEstado] = useState('digitando')
  const [erro, setErro] = useState('')
  const [repetir, setRepetir] = useState(false)
  const ocupado = useRef(false)
  const espera = useRef(0)
  useEffect(() => () => { clearTimeout(espera.current); soltar() }, [])

  async function enviar(valor) {
    if (ocupado.current || travado || valor.length < TAMANHO) return
    ocupado.current = true
    setErro('')
    setRepetir(false)
    setEstado('verificando')
    segurar()
    try {
      await conferir(valor)
      setEstado('sucesso')
      espera.current = setTimeout(() => { soltar(); pronto?.() }, CHECK)
    } catch (falha) {
      soltar()
      setErro(avisoAuth(falha))
      if (!ERRADO.includes(falha?.code)) {
        // Internet ou limite de tentativas: o código pode estar certo, então ele fica na tela.
        setRepetir(true)
        setEstado('digitando')
        ocupado.current = false
        return
      }
      setEstado('erro')
      espera.current = setTimeout(() => {
        setCodigo('')
        setEstado('digitando')
        ocupado.current = false
      }, TREMOR)
    }
  }
  function mudar(evento) {
    if (ocupado.current || travado) return
    const valor = soNumeros(evento.target.value)
    setCodigo(valor)
    setRepetir(false)
    if (valor) setErro('')
    if (valor !== codigo) enviar(valor)
  }
  // O cursor fica sempre no fim, onde está a caixa ativa.
  function noFim({ currentTarget: campo }) {
    const fim = campo.value.length
    if (campo.selectionStart === campo.selectionEnd && campo.selectionEnd !== fim) campo.setSelectionRange(fim, fim)
  }

  const parado = estado !== 'digitando'
  return <>
    <form className="campo-codigo" data-estado={estado} onSubmit={e => { e.preventDefault(); enviar(codigo) }}>
      <div className="codigo-caixas">
        <input id={id} name="codigo" type="text" inputMode="numeric" autoComplete="one-time-code" aria-label={rotulo}
          aria-invalid={!!erro && !repetir} aria-describedby={id + '-recado'} autoFocus={foco}
          readOnly={parado || travado} value={codigo} onChange={mudar} onSelect={noFim} />
        <div className="codigo-desenho" aria-hidden="true">
          {Array.from({ length: TAMANHO }, (_, i) => <span key={i} data-ativa={i === codigo.length || undefined}>
            {codigo[i] && <b key={codigo[i]}>{codigo[i]}</b>}
          </span>)}
        </div>
        {estado === 'sucesso' && <span className="codigo-check" aria-hidden="true"><PiCheckBold /></span>}
      </div>
      <div className="codigo-recado" id={id + '-recado'}>
        <p role="status">{estado === 'verificando' ? <><i className="codigo-giro" aria-hidden="true" />Verificando…</> : estado === 'sucesso' ? 'Código confirmado' : ''}</p>
        {erro && <p role="alert">{erro}</p>}
        {repetir && <button type="submit" className="codigo-link">Tentar de novo</button>}
      </div>
    </form>
    {children?.(parado || travado)}
  </>
}
