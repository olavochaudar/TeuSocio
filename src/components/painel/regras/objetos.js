// Reconhece o que é o registro pelo nome, para a conta de luz não ter o mesmo desenho da internet.
// A ordem importa: a primeira regra que combinar vale.
const regras = [
  ['seguro', /\bseguro/], ['emprestimo', /emprestimo|financiamento/], ['reserva', /reserva|poupanca|cofrinho/],
  ['investimento', /tesouro|\bcdb\b|\blc[ia]\b|fundo imob/], ['banco', /conta corrente|tarifa|anuidade/],
  ['frio', /geladeira|freezer|ar.condicionado|ventilador/], ['lavar', /lavadora|lava e seca|maquina de lavar|lavanderia/],
  ['cozinha', /fogao|micro.?ondas|forno|panela|airfryer/], ['moveis', /sofa|movel|moveis|guarda.roupa|colchao|\bcama\b/],
  ['computador', /notebook|computador|laptop|impressora/], ['tv', /\btv\b|televisao/],
  ['internet', /internet|wi.?fi|\bfibra\b|banda larga/], ['celular', /celular|telefone|recarga|\bchip\b/],
  ['energia', /energia|\bluz\b|eletricidade/], ['agua', /\bagua\b|esgoto|saneamento/],
  ['combustivel', /combustivel|gasolina|etanol|diesel/], ['gas', /\bgas\b|botijao/],
  ['aluguel', /aluguel|condominio/], ['mercado', /supermercado|\bmercado\b(?! (livre|pago))|\bfeira\b|hortifruti|acougue/],
  ['cafe', /\bcafe\b|padaria/], ['lanche', /lanche|hamburguer|pizza/], ['remedio', /farmacia|remedio|drogaria/],
  ['dentista', /dentista|ortodont/], ['academia', /academia|pilates|crossfit/], ['pet', /\bpet\b|veterinari|\bracao\b/],
  ['roupa', /roupa|calcado|\btenis\b|uniforme/], ['livro', /livro|apostila/], ['viagem', /viagem|passagem|hotel|ferias/],
  ['jogo', /\bjogos?\b|\bgames?\b|videogame/], ['cinema', /cinema|\bfilme/], ['frete', /frete|entrega|correios|transportadora/],
  ['equipe', /funcionari|folha de pagamento|diarista|prestador/], ['ferramenta', /equipamento|ferramenta|conserto|manutencao|reforma/],
  ['carro', /\bcarro\b|\bmoto\b|veiculo|\bipva\b/], ['imovel', /\bcasa\b|apartamento|terreno|\bimovel/],
]
const limpar = t => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export const objetoDe = nome => regras.find(([, regra]) => regra.test(limpar(nome)))?.[0]
