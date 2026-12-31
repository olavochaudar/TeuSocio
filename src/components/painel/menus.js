// Menu de cada produto. Nenhum link leva ao outro ambiente.
import {
  PiArrowsDownUp, PiArrowsDownUpFill, PiBank, PiBankFill, PiBell, PiBellFill, PiCalendarDots, PiCalendarDotsFill, PiChartDonut,
  PiChartDonutFill, PiCheckSquare, PiCheckSquareFill, PiFileText, PiFileTextFill, PiForkKnife, PiForkKnifeFill, PiHouse, PiHouseFill,
  PiLightbulb, PiLightbulbFill, PiReceipt, PiReceiptFill, PiRepeat, PiRepeatFill, PiScales, PiScalesFill, PiSlidersHorizontal, PiSlidersHorizontalFill,
  PiAddressBook, PiAddressBookFill, PiArrowsLeftRight, PiArrowsLeftRightFill, PiPercent, PiPercentFill, PiSquaresFour, PiSquaresFourFill, PiStack, PiStackFill,
  PiClipboardText, PiClipboardTextFill, PiStorefront, PiStorefrontFill, PiTarget, PiTargetFill, PiTruck, PiTruckFill, PiUsersThree, PiUsersThreeFill,
} from 'react-icons/pi'
import { comImpostos } from './regras/empresa'
import { comTarefas } from '../../acesso/recursos'

const impostos = comImpostos ? [['impostos', 'Impostos', PiPercent, PiPercentFill]] : []
const agenda = ['agenda', 'CalenSócio', PiCalendarDots, PiCalendarDotsFill]
const automatico = ['automatico', 'Automático', PiRepeat, PiRepeatFill]
const alertas = ['alertas', 'Alertas', PiBell, PiBellFill]
const central = ['alertas', 'Inteligência', PiLightbulb, PiLightbulbFill]
const tarefas = ['tarefas', 'Tarefas', PiCheckSquare, PiCheckSquareFill]
const planejador = ['planejador', 'Planejar gastos', PiSlidersHorizontal, PiSlidersHorizontalFill]
const bancos = ['bancos', 'Contas e cartões', PiBank, PiBankFill]
const dividas = ['dividas', 'Dívidas e parcelas', PiStack, PiStackFill]
const orcamento = ['orcamento', 'Orçamento', PiChartDonut, PiChartDonutFill]
const metas = ['metas', 'Metas', PiTarget, PiTargetFill]
const relatorios = ['relatorios', 'Relatórios', PiFileText, PiFileTextFill]

export const menus = {
  pf: {
    principais: [
      ['inicio', 'Visão geral', PiSquaresFour, PiSquaresFourFill],
      ['movimentos', 'Receitas e despesas', PiArrowsDownUp, PiArrowsDownUpFill],
      agenda, automatico, alertas,
    ],
    grupos: [
      { titulo: 'Planejamento', fixo: true, links: [orcamento, metas, ['contas', 'Contas a pagar', PiReceipt, PiReceiptFill], dividas, relatorios] },
      { titulo: 'Carteira', fixo: true, links: [bancos, ['patrimonio', 'Ativos e passivos', PiScales, PiScalesFill]] },
      { titulo: 'Dia a dia', links: [tarefas, ['cotidiano', 'Comida e transporte', PiForkKnife, PiForkKnifeFill], planejador] },
    ],
    dock: [
      ['inicio', 'Início', PiHouse, PiHouseFill],
      ['movimentos', 'Extrato', PiArrowsDownUp, PiArrowsDownUpFill],
      ['agenda', 'Calendário', PiCalendarDots, PiCalendarDotsFill],
      ['contas', 'A pagar', PiReceipt, PiReceiptFill],
    ],
  },
  pj: {
    principais: [
      ['inicio', 'Visão da empresa', PiStorefront, PiStorefrontFill],
      ['caixa', 'Fluxo de caixa', PiArrowsLeftRight, PiArrowsLeftRightFill],
      ['contas', 'A pagar e a receber', PiReceipt, PiReceiptFill],
      ['movimentos', 'Receitas e despesas', PiArrowsDownUp, PiArrowsDownUpFill],
      relatorios, central,
    ],
    grupos: [
      { titulo: 'Gestão', fixo: true, links: [
        ...impostos,
        ['equipe', 'Funcionários', PiUsersThree, PiUsersThreeFill],
        ...(comTarefas ? [['delegadas', 'Tarefas da equipe', PiClipboardText, PiClipboardTextFill]] : []),
        ['clientes', 'Clientes', PiAddressBook, PiAddressBookFill],
        ['fornecedores', 'Fornecedores', PiTruck, PiTruckFill],
      ] },
      { titulo: 'Financeiro', fixo: true, links: [bancos, dividas, ['patrimonio', 'Bens e dívidas', PiScales, PiScalesFill], orcamento, metas] },
      { titulo: 'Rotina', links: [agenda, tarefas, automatico, planejador] },
    ],
    dock: [
      ['inicio', 'Início', PiHouse, PiHouseFill],
      ['caixa', 'Caixa', PiArrowsLeftRight, PiArrowsLeftRightFill],
      ['contas', 'Contas', PiReceipt, PiReceiptFill],
      ...impostos,
      ['equipe', 'Equipe', PiUsersThree, PiUsersThreeFill],
    ],
  },
}
