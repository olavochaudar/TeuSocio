// Verificação contra robôs (Cloudflare Turnstile). Fica desligada enquanto VITE_TURNSTILE_SITE_KEY não existir.
// Aqui só se pede o comprovante. Quem confere é a porta de entrada (supabase/functions/entrada), com a chave secreta guardada no Supabase.
import { useEffect, useRef } from 'react'

const chave = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim()
const LIMITE = 60000

let carga
function carregar() {
  return carga ??= new Promise((pronto, falha) => {
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.onload = () => pronto(window.turnstile)
    script.onerror = () => { carga = null; script.remove(); falha(erroRobo()) }
    document.head.append(script)
  })
}
const erroRobo = () => Object.assign(new Error(), { code: 'captcha_failed' })

export function useRobo() {
  const caixa = useRef(null)
  const atual = useRef(null)

  useEffect(() => {
    if (!chave) return
    let id, espera, comprovante = '', falhou = false, ativo = true
    const terminar = (como, valor) => { clearTimeout(espera?.prazo); const e = espera; espera = null; e?.[como](valor) }
    const montar = () => carregar().then(turnstile => {
      if (!ativo) return
      falhou = false
      id = turnstile.render(caixa.current, {
        sitekey: chave, appearance: 'interaction-only', size: 'flexible', language: 'pt-br',
        callback: t => { falhou = false; if (espera) terminar('pronto', t); else comprovante = t },
        'expired-callback': () => { comprovante = '' },
        'error-callback': () => { falhou = true; terminar('falha', erroRobo()); return true },
      })
    }).catch(erro => { falhou = true; terminar('falha', erro) })
    montar()
    atual.current = {
      pegar() {
        if (comprovante) { const t = comprovante; comprovante = ''; return Promise.resolve(t) }
        const promessa = new Promise((pronto, falha) => {
          espera = { pronto, falha, prazo: setTimeout(() => terminar('falha', erroRobo()), LIMITE) }
        })
        // Uma falha anterior merece outra tentativa quando a pessoa envia de novo.
        if (falhou) { if (id === undefined) montar(); else window.turnstile.reset(id) }
        return promessa
      },
      // Cada comprovante vale uma vez só.
      renovar() { comprovante = ''; if (id !== undefined) window.turnstile.reset(id) },
    }
    return () => {
      ativo = false
      terminar('falha', erroRobo())
      if (id !== undefined) window.turnstile.remove(id)
    }
  }, [])

  return {
    campo: chave ? <div ref={caixa} className="robo" /> : null,
    // Executa o pedido com um comprovante novo e já prepara o próximo.
    async usar(pedido) {
      if (!chave) return pedido()
      const t = await atual.current.pegar()
      try { return await pedido(t) } finally { atual.current?.renovar() }
    },
  }
}
