// Notas e recibos ficam só neste aparelho (IndexedDB). No registro vai apenas o nome do arquivo.
export const TIPOS = { 'application/pdf': 'PDF', 'image/jpeg': 'Imagem', 'image/png': 'Imagem', 'image/webp': 'Imagem' }
export const MAXIMO = 5 * 1024 * 1024
export const POR_REGISTRO = 5

export function recusar(arquivo, quantos) {
  if (!Object.hasOwn(TIPOS, arquivo.type)) return 'Escolha um PDF ou uma imagem JPG, PNG ou WebP.'
  if (arquivo.size > MAXIMO) return 'O arquivo precisa ter até 5 MB.'
  if (quantos >= POR_REGISTRO) return 'Cada registro guarda até ' + POR_REGISTRO + ' anexos.'
  return ''
}

const abrir = () => new Promise((pronto, falhou) => {
  const pedido = indexedDB.open('teusocio-anexos', 1)
  pedido.onupgradeneeded = () => pedido.result.createObjectStore('arquivos')
  pedido.onsuccess = () => pronto(pedido.result)
  pedido.onerror = () => falhou(pedido.error)
})
async function usar(modo, tarefa) {
  const banco = await abrir()
  try {
    return await new Promise((pronto, falhou) => {
      const t = banco.transaction('arquivos', modo)
      const pedido = tarefa(t.objectStore('arquivos'))
      t.oncomplete = () => pronto(pedido.result)
      t.onerror = t.onabort = () => falhou(t.error)
    })
  } finally { banco.close() }
}
// `dono` separa pessoa e produto: um ambiente não abre o arquivo do outro.
export const guardar = (dono, id, arquivo) => usar('readwrite', a => a.put(arquivo, dono + ':' + id))
export const buscar = (dono, id) => usar('readonly', a => a.get(dono + ':' + id))
export const apagar = (dono, id) => usar('readwrite', a => a.delete(dono + ':' + id))
