import { useRef, useState } from 'react'
import { FiArrowRight, FiAtSign, FiEdit2, FiEye, FiEyeOff, FiKey, FiLock, FiMail, FiPhone, FiUser } from 'react-icons/fi'
import { avisoAuth, cadastrar } from '../auth'
import { LoginSocial } from './LoginSocial'
import './CriaçãoConta.css'

const campos = [
  { nome: 'nome', titulo: 'Nome completo', exemplo: 'Seu nome e sobrenome', tipo: 'text', completar: 'name', Icone: FiUser },
  { nome: 'celular', titulo: 'Celular com DDD', exemplo: '(11) 91234-5678', tipo: 'tel', completar: 'tel', Icone: FiPhone },
  { nome: 'email', titulo: 'E-mail', exemplo: 'voce@exemplo.com', tipo: 'email', completar: 'email', Icone: FiMail },
  { nome: 'confirmacao', titulo: 'Confirme seu e-mail', exemplo: 'Repita seu e-mail', tipo: 'email', completar: 'off', Icone: FiAtSign },
  { nome: 'senha', titulo: 'Senha', exemplo: 'Crie uma senha', tipo: 'password', completar: 'new-password', Icone: FiLock },
  { nome: 'confirmarSenha', titulo: 'Confirme sua senha', exemplo: 'Repita a senha', tipo: 'password', completar: 'new-password', Icone: FiKey },
]

const camposResumo = campos.filter(({ nome }) => ['nome', 'celular', 'email'].includes(nome))

function validar(form) {
  const { nome, celular, email, confirmacao, senha, confirmarSenha } = form.elements
  const erros = {}
  if (!nome.value.trim()) erros.nome = 'Informe seu nome.'
  if (!/^(?:\+?55)?[1-9]\d9\d{8}$/.test(celular.value.replace(/[\s().-]/g, ''))) {
    erros.celular = 'Informe o DDD e os 9 dígitos do celular.'
  }
  if (!email.validity.valid || !email.value.split('@')[1]?.includes('.')) {
    erros.email = 'Informe um e-mail como voce@exemplo.com.'
  }
  if (!confirmacao.value) erros.confirmacao = 'Repita seu e-mail.'
  else if (email.value.toLowerCase() !== confirmacao.value.toLowerCase()) {
    erros.confirmacao = 'Os e-mails estão diferentes. Confira os dois campos.'
  }
  if (!senha.value) erros.senha = 'Crie uma senha.'
  if (!confirmarSenha.value) erros.confirmarSenha = 'Repita sua senha.'
  else if (senha.value !== confirmarSenha.value) {
    erros.confirmarSenha = 'As senhas não coincidem.'
  }
  return erros
}

export const CriaçãoConta = () => {
  const [erros, setErros] = useState({})
  const [revisao, setRevisao] = useState(null)
  const [visiveis, setVisiveis] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [falha, setFalha] = useState('')
  const [verificarEmail, setVerificarEmail] = useState(false)
  const titulo = useRef(null)

  async function confirmar(event) {
    event.preventDefault()
    if (enviando) return
    const form = event.currentTarget
    const { senha } = form.elements
    setEnviando(true)
    setFalha('')
    try {
      const dados = await cadastrar(revisao, senha.value)
      if (!dados.session) {
        form.reset()
        setVerificarEmail(true)
        window.scrollTo(0, 0)
      }
    } catch (erro) {
      setFalha(avisoAuth(erro))
    } finally {
      setEnviando(false)
    }
  }

  function revisar(event) {
    event.preventDefault()
    const form = event.currentTarget
    const pendencias = validar(form)
    setErros(pendencias)
    const primeiro = Object.keys(pendencias)[0]
    if (primeiro) {
      form.elements[primeiro].focus()
      return
    }
    setVisiveis({})
    setRevisao(Object.fromEntries(camposResumo.map(({ nome }) => [nome, form.elements[nome].value])))
    titulo.current.focus()
  }

  function conferirCampo(event) {
    const { form, name } = event.target
    const pendencias = validar(form)
    setErros(atuais => {
      const proximos = { ...atuais, [name]: pendencias[name] }
      if (name === 'email' && form.elements.confirmacao.value) {
        proximos.confirmacao = pendencias.confirmacao
      }
      if (name === 'senha' && form.elements.confirmarSenha.value) {
        proximos.confirmarSenha = pendencias.confirmarSenha
      }
      return proximos
    })
  }

  function corrigirCampo(event) {
    const { name } = event.target
    if (erros[name] || (name === 'email' && erros.confirmacao) || (name === 'senha' && erros.confirmarSenha)) {
      conferirCampo(event)
    }
  }

  if (verificarEmail) {
    return (
      <main className="tela-sessao">
        <section className="painel-sessao" role="status">
          <img src="/icones/envelope.webp" alt="" width="68" height="68" />
          <h1>Confira seu e-mail</h1>
          <p>Procure a mensagem de confirmação em <strong>{revisao.email}</strong> e abra o link neste navegador.</p>
          <a className="acao-conta" href="/">Voltar para entrar</a>
        </section>
      </main>
    )
  }

  return (
    <main className="contianer-criation-acont">
      <div className="logo">
        <picture>
          <img src="/logoteusocio.png" alt="Teu Sócio" width="3256" height="920" />
        </picture>

        <div className="conteudo-conta">
          <form className="form-cadastro" method="post" noValidate onSubmit={revisao ? confirmar : revisar} aria-labelledby="titulo-conta">
            <header className="cabecalho-conta">
              <img src="/icones/cracha.webp" alt="" width="60" height="60" />
              <div>
                <h1 className="title-form" id="titulo-conta" ref={titulo} tabIndex={-1}>
                  {revisao ? 'Confira seus dados' : 'Crie sua conta'}
                </h1>
                <p>{revisao ? 'Confira as informações antes de confirmar.' : 'Preencha todos os campos para continuar.'}</p>
              </div>
            </header>

            <div className="campos-conta" hidden={!!revisao}>
              {campos.map(({ nome, titulo, exemplo, tipo, completar, Icone }) => (
                <div className="campo-conta" key={nome}>
                  <label htmlFor={nome}>{titulo}</label>
                  <div className="entrada-conta">
                    <Icone aria-hidden="true" />
                    <input
                      id={nome} name={nome} type={visiveis[nome] ? 'text' : tipo} required
                      autoComplete={completar} placeholder={exemplo}
                      aria-invalid={!!erros[nome]}
                      aria-describedby={erros[nome] ? nome + '-erro' : undefined}
                      onBlur={conferirCampo}
                      onChange={corrigirCampo}
                    />
                    {tipo === 'password' && (
                      <button
                        className="mostrar-senha"
                        type="button"
                        aria-label={(visiveis[nome] ? 'Ocultar ' : 'Mostrar ') +
                          (nome === 'senha' ? 'senha' : 'confirmação de senha')}
                        aria-controls={nome}
                        onClick={() => setVisiveis(atual => ({ ...atual, [nome]: !atual[nome] }))}
                      >
                        {visiveis[nome] ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
                      </button>
                    )}
                  </div>
                  {erros[nome] && <p role="alert" id={nome + '-erro'}>{erros[nome]}</p>}
                </div>
              ))}
              <button className="acao-conta" type="submit">
                Revisar dados <FiArrowRight aria-hidden="true" />
              </button>
            </div>

            {revisao && (
              <>
                <dl className="resumo-conta">
                  {camposResumo.map(({ nome, titulo }) => (
                    <div key={nome}>
                      <dt>{titulo}</dt>
                      <dd>{revisao[nome]}</dd>
                    </div>
                  ))}
                </dl>
                {falha && <p className="erro-acesso" role="alert">{falha}</p>}
                <button type="submit" className="acao-conta" disabled={enviando}>
                  {enviando ? 'Confirmando…' : 'Confirmar conta'} <FiArrowRight aria-hidden="true" />
                </button>
                <button type="button" className="editar-conta" disabled={enviando} onClick={() => {
                  setFalha('')
                  setRevisao(null)
                  titulo.current.focus()
                }}>
                  Editar dados <FiEdit2 aria-hidden="true" />
                </button>
              </>
            )}
            <div className="acoes-acesso">
              <p className="acesso-conta">Já é sócio? <a href="/">Entrar na minha conta</a></p>
              {!revisao && <LoginSocial />}
            </div>
          </form>

          <div className="arte-conta" aria-hidden="true">
            <img className="celular-conta" src="/teusocioimagemcelular.png" alt="" loading="lazy" />
            <img className="icone-conta moedas" src="/icones/moedas.webp" alt="" loading="lazy" />
            <img className="icone-conta envelope" src="/icones/envelope.webp" alt="" loading="lazy" />
            <img className="icone-conta cadeado" src="/icones/cadeado.webp" alt="" loading="lazy" />
          </div>
        </div>
      </div>
    </main>
  )
}
