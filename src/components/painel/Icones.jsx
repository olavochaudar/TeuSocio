import {
  PiAirplaneTiltFill, PiArrowsClockwiseFill, PiBankFill, PiBarbellFill, PiBookOpenFill, PiCarFill, PiChartLineUpFill, PiCoffeeFill, PiCookingPotFill,
  PiCouchFill, PiDeviceMobileFill, PiDropFill, PiFilmSlateFill, PiFlameFill, PiForkKnifeFill, PiGameControllerFill, PiGasPumpFill, PiGraduationCapFill,
  PiHamburgerFill, PiHandshakeFill, PiHeartbeatFill, PiHouseFill, PiKeyFill, PiLaptopFill, PiLightningFill, PiMoneyFill, PiMusicNotesFill, PiPackageFill,
  PiPawPrintFill, PiPiggyBankFill, PiPillFill, PiReceiptFill, PiShieldCheckFill, PiShoppingCartFill, PiSnowflakeFill, PiStorefrontFill, PiTagFill,
  PiTelevisionFill, PiToothFill, PiTruckFill, PiTShirtFill, PiUsersFill, PiWashingMachineFill, PiWifiHighBold, PiWrenchFill,
} from 'react-icons/pi'
import { Marca } from './Marca'
import { marcaDoBanco, marcaDoServico } from './regras/marcas'
import { ehApp, servicoDe } from './regras/servicos'
import { objetoDe } from './regras/objetos'

/* Uma família só (Phosphor), com duas funções:
   cheio e colorido = o que é o registro (dentro do Selo); em linha = menu e botões. */
const desenhos = {
  Casa: [PiHouseFill, 'azul'],
  Alimentação: [PiForkKnifeFill, 'ambar'],
  Transporte: [PiCarFill, 'azul'],
  Saúde: [PiHeartbeatFill, 'rosa'],
  Educação: [PiGraduationCapFill, 'azul'],
  Lazer: [PiMusicNotesFill, 'rosa'],
  Assinaturas: [PiArrowsClockwiseFill, 'ambar'],
  Impostos: [PiReceiptFill, 'rosa'],
  Salário: [PiMoneyFill, 'verde'],
  Vendas: [PiStorefrontFill, 'verde'],
  Fornecedores: [PiPackageFill, 'ambar'],
  Outros: [PiTagFill, 'verde'],
  Aluguel: [PiKeyFill, 'verde'],
  'Água, luz e internet': [PiLightningFill, 'ambar'],
  Marketing: [PiChartLineUpFill, 'azul'],
  Manutenção: [PiWrenchFill, 'verde'],
  'Taxas bancárias': [PiBankFill, 'rosa'],
  Empréstimos: [PiHandshakeFill, 'rosa'],
  'Aporte dos sócios': [PiPiggyBankFill, 'verde'],
  'Retirada dos sócios': [PiUsersFill, 'azul'],
  Transferência: [PiArrowsClockwiseFill, 'azul'],
}
const objetos = {
  seguro: [PiShieldCheckFill, 'verde'], emprestimo: [PiHandshakeFill, 'rosa'], reserva: [PiPiggyBankFill, 'verde'], investimento: [PiChartLineUpFill, 'verde'],
  banco: [PiBankFill, 'verde'], frio: [PiSnowflakeFill, 'azul'], lavar: [PiWashingMachineFill, 'azul'], cozinha: [PiCookingPotFill, 'ambar'],
  moveis: [PiCouchFill, 'ambar'], computador: [PiLaptopFill, 'azul'], tv: [PiTelevisionFill, 'azul'], internet: [PiWifiHighBold, 'azul'],
  celular: [PiDeviceMobileFill, 'azul'], energia: [PiLightningFill, 'ambar'], agua: [PiDropFill, 'azul'], combustivel: [PiGasPumpFill, 'ambar'],
  gas: [PiFlameFill, 'ambar'], aluguel: [PiKeyFill, 'verde'], mercado: [PiShoppingCartFill, 'ambar'], cafe: [PiCoffeeFill, 'ambar'],
  lanche: [PiHamburgerFill, 'ambar'], remedio: [PiPillFill, 'rosa'], dentista: [PiToothFill, 'rosa'], academia: [PiBarbellFill, 'rosa'],
  pet: [PiPawPrintFill, 'ambar'], roupa: [PiTShirtFill, 'rosa'], livro: [PiBookOpenFill, 'azul'], viagem: [PiAirplaneTiltFill, 'azul'],
  jogo: [PiGameControllerFill, 'rosa'], cinema: [PiFilmSlateFill, 'rosa'], frete: [PiTruckFill, 'ambar'], equipe: [PiUsersFill, 'verde'],
  ferramenta: [PiWrenchFill, 'verde'], carro: [PiCarFill, 'azul'], imovel: [PiHouseFill, 'verde'],
}

export function Selo({ icone: Icone, tom }) {
  return <span className="selo" data-tom={tom} aria-hidden="true"><Icone /></span>
}

// A marca vem primeiro, depois o que o nome diz e, por último, a categoria.
export function IconeRegistro({ item }) {
  if (item.tipo === 'banco') return <Marca id={marcaDoBanco(item)} />
  if (item.tipo === 'investimento') return <Selo icone={PiChartLineUpFill} tom="verde" />
  const servico = item.tipo === 'saida' && servicoDe(item)
  const marca = ehApp(servico) ? (servico === 'outro' ? 'app' : servico) : marcaDoServico(item.nome)
  if (marca) return <Marca id={marca} />
  // Um limite é da categoria inteira, não de um objeto.
  const [icone, tom] = (item.tipo !== 'limite' && objetos[objetoDe(item.nome)]) || []
  return icone ? <Selo icone={icone} tom={tom} /> : <IconeCategoria categoria={item.categoria} />
}

export function IconeCategoria({ categoria }) {
  const [icone, tom] = Object.hasOwn(desenhos, categoria) ? desenhos[categoria] : desenhos.Outros
  return <Selo icone={icone} tom={tom} />
}
