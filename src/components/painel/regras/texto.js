// Textos curtos que se repetem nas telas da empresa.
export const nomeMes = mes => new Date(mes + '-01T12:00').toLocaleDateString('pt-BR', { month: 'long' })
export const porcento = n => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + '%'
export const Mes = mes => nomeMes(mes).replace(/^./, l => l.toUpperCase())
export const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios)
