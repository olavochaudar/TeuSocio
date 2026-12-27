import {
  SiAiqfome, SiAirbnb, SiAmericanexpress, SiBurgerking, SiDuolingo, SiGoogleplay, SiIfood, SiMastercard, SiMcdonalds, SiMercadopago,
  SiNetflix, SiNubank, SiPaypal, SiPicpay, SiPlaystation, SiShopee, SiSpotify, SiUber, SiVisa, SiYoutube,
} from 'react-icons/si'
import { PiBankFill, PiDeviceMobileFill } from 'react-icons/pi'

// Cores oficiais de cada marca, sobre fundo branco.
const desenhos = {
  nubank: [SiNubank, '#820ad1'], mercadopago: [SiMercadopago, '#009ee3'], picpay: [SiPicpay, '#1a9e4b'],
  visa: [SiVisa, '#1a1f71'], mastercard: [SiMastercard, '#eb001b'], amex: [SiAmericanexpress, '#016fd0'],
  ifood: [SiIfood, '#ea1d2c'], aiqfome: [SiAiqfome, '#7a1fa2'], app: [PiDeviceMobileFill, '#00614a'], uber: [SiUber, '#000000'], netflix: [SiNetflix, '#e50914'], spotify: [SiSpotify, '#15883e'],
  youtube: [SiYoutube, '#ff0000'], shopee: [SiShopee, '#ee4d2d'], airbnb: [SiAirbnb, '#ff385c'], mcdonalds: [SiMcdonalds, '#d9931a'],
  burgerking: [SiBurgerking, '#d62300'], playstation: [SiPlaystation, '#0070d1'], paypal: [SiPaypal, '#003087'],
  googleplay: [SiGoogleplay, '#01875f'], duolingo: [SiDuolingo, '#3f8f01'],
}
// Sem desenho com licença conferida, ou com logo que não se lê em tamanho pequeno: aparecem com o nome ou a inicial, na cor da marca.
const letras = { c6: ['C6', '#ffffff', '#242424'], '99food': ['99', '#1a1a1a', '#ffdd00'], '99': ['99', '#1a1a1a', '#ffdd00'], rappi: ['R', '#ffffff', '#d93a16'], keeta: ['K', '#1a1a1a', '#ffd100'], indrive: ['in', '#1a1a1a', '#c1f11d'] }
// Logos largos cujo símbolo fica à esquerda aparecem só com o símbolo no quadrado.
const arquivos = ['itau', 'bradesco', 'bb', 'caixa', 'santander', 'inter', 'c6', 'btg', 'xp', 'sicoob', 'sicredi',
  'pagbank', 'pan', 'will', 'banrisul', 'bv', 'elo', 'hipercard']
const comSimbolo = ['bradesco', 'santander', 'sicoob', 'sicredi', 'pagbank', 'pan', 'banrisul', 'btg']

export function Marca({ id }) {
  if (letras[id]) return <span className="selo selo-marca selo-letra" aria-hidden="true" style={{ color: letras[id][1], background: letras[id][2] }}>{letras[id][0]}</span>
  const [Icone, cor] = desenhos[id] || [PiBankFill]
  return <span className="selo selo-marca" aria-hidden="true" style={cor && { color: cor }}>
    {arquivos.includes(id)
      ? <img src={'/marcas/' + id + '.svg'} alt="" data-simbolo={comSimbolo.includes(id) || undefined} />
      : <Icone />}
  </span>
}
