// Marcas usadas só para a pessoa reconhecer de onde é o registro.
// Origem e licença de cada desenho: public/marcas/LEIA-ME.md
export const bancos = [
  ['nubank', 'Nubank'], ['itau', 'Itaú'], ['bradesco', 'Bradesco'], ['bb', 'Banco do Brasil'], ['caixa', 'Caixa'],
  ['santander', 'Santander'], ['inter', 'Inter'], ['c6', 'C6 Bank'], ['mercadopago', 'Mercado Pago'], ['picpay', 'PicPay'],
  ['pagbank', 'PagBank'], ['btg', 'BTG Pactual'], ['xp', 'XP'], ['sicoob', 'Sicoob'], ['sicredi', 'Sicredi'],
  ['pan', 'Banco Pan'], ['will', 'Will Bank'], ['banrisul', 'Banrisul'], ['bv', 'Banco BV'], ['outro', 'Outro'],
]
export const bandeiras = [['visa', 'Visa'], ['mastercard', 'Mastercard'], ['elo', 'Elo'], ['amex', 'Amex'], ['hipercard', 'Hipercard']]
export const nomeDe = id => [...bancos, ...bandeiras].find(([k]) => k === id)?.[1]

const servicos = [
  ['ifood', /ifood/], ['uber', /\buber\b/], ['netflix', /netflix/], ['spotify', /spotify/], ['youtube', /youtube/],
  ['shopee', /shopee/], ['airbnb', /airbnb/], ['mcdonalds', /mc ?donald/], ['burgerking', /burger ?king/],
  ['playstation', /playstation/], ['paypal', /paypal/], ['googleplay', /google play/], ['duolingo', /duolingo/],
]
const doBanco = [
  ['nubank', /nubank|^nu\b/], ['itau', /\bitau\b/], ['bradesco', /bradesco/], ['bb', /banco do brasil|^bb\b/], ['caixa', /^caixa( |$)/],
  ['santander', /santander/], ['inter', /^(banco )?inter\b/], ['c6', /\bc6\b/], ['mercadopago', /mercado ?pago/], ['picpay', /picpay/],
  ['pagbank', /pagbank|pagseguro/], ['btg', /\bbtg\b/], ['xp', /\bxp\b/], ['sicoob', /sicoob/], ['sicredi', /sicredi/],
]
const limpar = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const achar = (lista, nome) => lista.find(([, regra]) => regra.test(limpar(nome)))?.[0]
export const marcaDoServico = nome => achar(servicos, nome)
export const marcaDoBanco = item => item.marca || achar(doBanco, item.nome)
