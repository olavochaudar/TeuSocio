import { PiAddressBookFill, PiTruckFill } from 'react-icons/pi'

export const textos = {
  clientes: { tipo: 'cliente', titulo: 'Clientes', novo: 'Novo cliente', icone: PiAddressBookFill, tom: 'verde', aberto: 'A receber', total: 'Já comprou', lista: 'Vendas a receber', lancar: 'Venda a receber',
    vazio: 'Cadastre quem compra de você para ver quanto cada um já comprou e o que ainda falta receber.', semAberto: 'Nenhuma venda a receber.' },
  fornecedores: { tipo: 'fornecedor', titulo: 'Fornecedores', novo: 'Novo fornecedor', icone: PiTruckFill, tom: 'ambar', aberto: 'A pagar', total: 'Já pago', lista: 'Contas da empresa a pagar', lancar: 'Conta a pagar',
    vazio: 'Cadastre de quem você compra para ver quanto já pagou e o que ainda vence.', semAberto: 'Nenhuma conta da empresa em aberto.' },
}
