import React from 'react'
import { FiArrowRight } from 'react-icons/fi'
import { Carrosel } from './Carrosel'
import { ConviteSocio } from './ConviteSocio'
import './Cadastro.css'

export const Cadastro = () => {
  const cards = [
    {
      id: 1,
      imagem: '/cards/financas.webp',
      titulo: 'Organize suas finanças',
      descricao: 'Veja quanto entrou, quanto saiu e o que sobrou no mês.'
    },
    {
      id: 2,
      imagem: '/cards/negocio.webp',
      titulo: 'Gerencie seu negócio',
      descricao: 'Compare suas vendas com os custos e veja quanto ficou de lucro.'
    },
    {
      id: 3,
      imagem: '/cards/futuro.webp',
      titulo: 'Planeje seu futuro',
      descricao: 'Defina uma meta e veja quanto falta para alcançá-la.'
    },
  ]
  return (
    <main>
      <Carrosel />

      <div className='container-cadastro'>
        <div className='buttons-cadastro'>
          <p>Já e Sócio? <a href="">Então Clique aqui</a></p>
          <a className="acesso-mobile" href="/">
            Entrar na minha conta
            <FiArrowRight aria-hidden="true" />
          </a>
        </div>
        <div>
          <div className='text-cds'>
            <h1>
              <span className="titulo-desktop">Agora, já pra voce que ainda <span className='text-decoration'> nao e nosso Sócio</span></span>
              <span className="titulo-mobile">Ainda não é sócio?</span>
            </h1>
            <h3>Temos a Plataforma perfeita para voce, empreendedor ou para voce que quer apenas se organizar diaríamente</h3>
          </div>

          <div>
            {/* Cards */}
            <ol className='cards-cadastro' role='list'>
              {cards.map((card) => (
                <li key={card.id}>
                  <img src={card.imagem} alt="" width="128" height="128" loading="lazy" />
                  <h2>{card.titulo}</h2>
                  <p>{card.descricao}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <ConviteSocio />
      </div>

    </main >
  )
}
