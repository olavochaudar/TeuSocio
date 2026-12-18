import React from 'react'
import './Carrosel.css'

export const Carrosel = () => {

  const banners = [
    { nome: '1-bolo' },
    { nome: '2-viagem' },
    { nome: '3-loja' },
    { nome: '4-mercado' },
  ]

  return (
    <div className="carrossel-faixa">

      {banners.map((banner) => (

        <picture
          key={banner.nome}
          className="carrossel-slide"
          style={{
            '--fundo-desktop': `url("/${banner.nome}-Desktop.png")`,
            '--fundo-mobile': `url("/${banner.nome}-Mobile.png")`,
          }}
        >

          <source
            media="(max-width: 767px)"
            srcSet={`/${banner.nome}-Mobile.png`}
          />

          <img
            src={`/${banner.nome}-Desktop.png`}
            alt={banner.nome}
          />

        </picture>

      ))}

    </div>
  )
}