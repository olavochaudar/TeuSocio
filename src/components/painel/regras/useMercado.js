import { useCallback, useEffect, useState } from 'react'
import { atualizar, lerGuardado, recente } from './mercado'

// Cotações e taxas do Banco Central, compartilhadas pelas moedas e pelo comparador.
export function useMercado(hoje) {
  const [dados,setDados] = useState(lerGuardado)
  const [falhas,setFalhas] = useState([])
  const [buscando,setBuscando] = useState(false)
  const buscar = useCallback(async () => {
    setBuscando(true)
    const r = await atualizar(hoje,lerGuardado())
    setDados(r.dados)
    setFalhas(r.falhas)
    setBuscando(false)
  },[hoje])
  useEffect(() => {
    // Confere ao abrir e ao voltar para a aba, para quem deixa o app aberto o dia todo.
    const conferir = () => { if (!document.hidden && !recente(lerGuardado(),hoje)) buscar() }
    conferir()
    document.addEventListener('visibilitychange',conferir)
    return () => document.removeEventListener('visibilitychange',conferir)
  },[buscar,hoje])
  return { series: dados?.series ?? {}, falhas, buscando, buscar }
}
