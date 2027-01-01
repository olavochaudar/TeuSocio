// Confere de tempos em tempos se este aparelho ainda tem acesso e se há aviso para a pessoa.
export const INTERVALO = 60000
export const CONFERIR = 'teusocio:conferir-acesso'

// `buscar` traz os avisos; `encerrada` diz se a conta foi desconectada daqui (e já limpa a sessão do aparelho).
export async function conferirAcesso({ buscar, encerrada }) {
  try {
    const avisos = await buscar()
    return { avisos: avisos && (avisos.aparelhos?.length || avisos.tentativa) ? avisos : null }
  } catch (erro) {
    // Sem internet ninguém é desconectado. Só uma recusa do servidor leva a conferir a sessão.
    if (!erro?.code) return {}
    try { return await encerrada() ? { saiu: true } : {} } catch { return {} }
  }
}

export function vigiarAcesso(portas, ouvir, intervalo = INTERVALO) {
  let ativo = true, ocupado = false
  const conferir = async () => {
    if (!ativo || ocupado || document.hidden) return
    ocupado = true
    const r = await conferirAcesso(portas)
    ocupado = false
    if (ativo) ouvir(r)
  }
  conferir()
  const timer = setInterval(conferir, intervalo)
  document.addEventListener('visibilitychange', conferir)
  window.addEventListener('focus', conferir)
  window.addEventListener(CONFERIR, conferir)
  return () => {
    ativo = false
    clearInterval(timer)
    document.removeEventListener('visibilitychange', conferir)
    window.removeEventListener('focus', conferir)
    window.removeEventListener(CONFERIR, conferir)
  }
}
