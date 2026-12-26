import { marcaDoBanco } from './marcas.js'

// Tons dos cartões ilustrativos, do claro para o escuro.
const cores = {
  nubank:['#8a1fd6','#3d0769'], itau:['#f0761a','#8a3204'], bradesco:['#d8143f','#6d0722'], bb:['#2b57b8','#0e2459'], caixa:['#1c74bb','#0a3560'],
  santander:['#e0201b','#73090a'], inter:['#f5842b','#94400a'], c6:['#4a4a4c','#151516'], mercadopago:['#1b9ade','#0a4a78'], picpay:['#1f9d57','#0a4d2a'],
  pagbank:['#37a06b','#0f5043'], btg:['#1f4a86','#0a1e3d'], xp:['#3a3a3c','#0e0e10'], sicoob:['#0f7a78','#053c3d'], sicredi:['#3f9d3a','#144a1b'],
  pan:['#1c8ed6','#083f6e'], will:['#d3a80c','#6b5202'], banrisul:['#2a6fc4','#0c2f5e'], bv:['#3457c9','#12235f'],
}
export const fundo = item => {
  const [claro, escuro] = cores[marcaDoBanco(item)] || ['#00805c', '#003a2e']
  return { '--claro': claro, '--escuro': escuro }
}
