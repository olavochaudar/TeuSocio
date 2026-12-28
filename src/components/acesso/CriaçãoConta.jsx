import { useRef, useState, useSyncExternalStore } from 'react'
import { PiArrowLeftBold, PiArrowRightBold, PiBriefcaseDuotone, PiHashBold, PiAtBold, PiPencilSimpleDuotone, PiEyeDuotone, PiEyeSlashDuotone, PiKeyDuotone, PiLockDuotone, PiEnvelopeSimpleDuotone, PiPhoneDuotone, PiUserDuotone } from 'react-icons/pi'
import { avisoAuth, cadastrar } from '../../auth'
import { erroSenha } from '../../acesso/protecao'
import { useRobo } from '../../acesso/useRobo'
import { ArteConta } from './ArteConta'
import { Reenviar } from './Reenviar'
import { LoginSocial } from './LoginSocial'
import './CriaçãoConta.css'

const camposPessoais = [
  { nome: 'nome', titulo: 'Nome completo', exemplo: 'Seu nome e sobrenome', tipo: 'text', completar: 'name', Icone: PiUserDuotone },
  { nome: 'celular', titulo: 'Celular com DDD', exemplo: '(11) 91234-5678', tipo: 'tel', completar: 'tel', Icone: PiPhoneDuotone },
  { nome: 'email', titulo: 'E-mail', exemplo: 'voce@exemplo.com', tipo: 'email', completar: 'email', Icone: PiEnvelopeSimpleDuotone },
  { nome: 'confirmacao', titulo: 'Confirme seu e-mail', exemplo: 'Repita seu e-mail', tipo: 'email', completar: 'off', Icone: PiAtBold },
  { nome: 'senha', titulo: 'Senha', exemplo: '10 caracteres, letras e números', tipo: 'password', completar: 'new-password', Icone: PiLockDuotone },
  { nome: 'confirmarSenha', titulo: 'Confirme sua senha', exemplo: 'Repita a senha', tipo: 'password', completar: 'new-password', Icone: PiKeyDuotone },
]

const camposEmpresa = [
  { nome: 'empresa', titulo: 'Nome da empresa', exemplo: 'Razão social', tipo: 'text', completar: 'organization', Icone: PiBriefcaseDuotone },
  { nome: 'cnpj', titulo: 'CNPJ', exemplo: '00.000.000/0000-00', tipo: 'text', completar: 'off', Icone: PiHashBold },
  ...camposPessoais,
]

const telaPequena = window.matchMedia('(max-width: 767px)')
const lerTela = () => telaPequena.matches
function observarTela(atualizar) {
  telaPequena.addEventListener('change', atualizar)
  return () => telaPequena.removeEventListener('change', atualizar)
}

const camposAcesso = ['email', 'confirmacao', 'senha', 'confirmarSenha']

function orientarCadastro(etapa, pj, mobile) {
  if (etapa === 3) return 'Confira seu e-mail e celular antes de confirmar.'
  if (etapa === 2) return 'Use um e-mail que você acessa e escolha uma senha exclusiva para o Teu Sócio.'
  if (pj) return 'Informe os dados da empresa e do responsável.'
  return mobile ? 'Comece com seu nome e celular.' : 'Use seus dados pessoais para começar.'
}

function validar(form, apenasDados = false) {
  const { nome, celular, email, confirmacao, senha, confirmarSenha, empresa, cnpj } = form.elements
  const erros = {}
  if (empresa && !empresa.value.trim()) erros.empresa = 'Informe o nome da empresa.'
  if (cnpj && !/^[a-z0-9]{12}\d{2}$/i.test(cnpj.value.replace(/[./\s-]/g, ''))) {
    erros.cnpj = 'Use os 14 caracteres do CNPJ, com ou sem pontuação.'
  }
  if (!nome.value.trim()) erros.nome = 'Informe seu nome.'
  if (!/^(?:\+?55)?[1-9]\d9\d{8}$/.test(celular.value.replace(/[\s().-]/g, ''))) {
    erros.celular = 'Informe o DDD e os 9 dígitos do celular.'
  }
  if (apenasDados) return erros
  if (!email.validity.valid || !email.value.split('@')[1]?.includes('.')) {
    erros.email = 'Informe um e-mail como voce@exemplo.com.'
  }
  if (!confirmacao.value) erros.confirmacao = 'Repita seu e-mail.'
  else if (email.value.toLowerCase() !== confirmacao.value.toLowerCase()) {
    erros.confirmacao = 'Os e-mails estão diferentes. Confira os dois campos.'
  }
  const fraca = erroSenha(senha.value, { email: email.value, nome: nome.value })
  if (fraca) erros.senha = fraca
  if (!confirmarSenha.value) erros.confirmarSenha = 'Repita sua senha.'
  else if (senha.value !== confirmarSenha.value) {
    erros.confirmarSenha = 'As senhas não coincidem.'
  }
  return erros
}

export const CriaçãoConta = ({ pj = false }) => {
  const campos = pj ? camposEmpresa : camposPessoais
  const camposResumo = campos.filter(({ nome }) => ['empresa', 'cnpj', 'nome', 'celular', 'email'].includes(nome))
  const login = pj ? '/login-pj' : '/login'
  const [erros, setErros] = useState({})
  const [revisao, setRevisao] = useState(null)
  const [visiveis, setVisiveis] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [falha, setFalha] = useState('')
  const [verificarEmail, setVerificarEmail] = useState(false)
  const titulo = useRef(null)
  const robo = useRobo()
  const mobile = useSyncExternalStore(observarTela, lerTela)
  const [acesso, setAcesso] = useState(false)
  const etapa = revisao ? 3 : mobile && acesso ? 2 : 1
  const apenasDados = mobile && etapa === 1

  function mostrarCampo(nome) {
    if (!mobile) return true
    return camposAcesso.includes(nome) ? etapa === 2 : etapa === 1
  }

  function irParaAcesso(abrir) {
    setAcesso(abrir)
    setVisiveis({})
    setErros({})
    requestAnimationFrame(() => {
      titulo.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }

  async function confirmar(event) {
    event.preventDefault()
    if (enviando) return
    const form = event.currentTarget
    const { senha } = form.elements
    setEnviando(true)
    setFalha('')
    try {
      const dados = await robo.usar(t => cadastrar(revisao, senha.value, t))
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
    const pendencias = validar(form, apenasDados)
    setErros(pendencias)
    const primeiro = Object.keys(pendencias)[0]
    if (primeiro) {
      if (mobile && !camposAcesso.includes(primeiro)) setAcesso(false)
      requestAnimationFrame(() => form.elements[primeiro].focus())
      return
    }
    if (apenasDados) {
      irParaAcesso(true)
      return
    }
    setVisiveis({})
    setRevisao(Object.fromEntries(camposResumo.map(({ nome }) => [nome, form.elements[nome].value])))
    titulo.current.focus()
    if (mobile) window.scrollTo(0, 0)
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
          <h1>Confirme seu e-mail</h1>
          <p>Se <strong>{revisao.email}</strong> ainda não tiver conta, você vai receber um link. Abra-o neste navegador para poder entrar.</p>
          <p>Não chegou? Veja o spam. Se você já tem conta, entre ou use “Esqueci minha senha”.</p>
          <Reenviar email={revisao.email} />
          <a className="acao-conta" href={login}>Já confirmei, quero entrar</a>
        </section>
      </main>
    )
  }

  return (
    <main className="contianer-criation-acont">
      <div className="logo">
        <a className="logo-cadastro" href="/" aria-label="Voltar ao início">
          <img src="/img/logoteusocio.webp" alt="Teu Sócio" width="3256" height="920" />
        </a>

        <div className={mobile && etapa > 1 ? 'conteudo-conta etapa-interna' : 'conteudo-conta'}>
          <div className="apresentacao-conta">
            <strong>{pj ? 'Quanto sobrou das vendas?' : 'Pra onde vai seu dinheiro?'}</strong>
            <p>{pj ? 'Compare vendas e custos para ver o lucro do mês.' : 'Veja o que entra, o que sai e quanto sobra no mês.'}</p>
          </div>
          <form className="form-cadastro" method="post" noValidate onSubmit={revisao ? confirmar : revisar} aria-labelledby="titulo-conta">
            {mobile && (
              <div className="etapa-conta" aria-live="polite">
                <span>Etapa {etapa} de 3</span>
                {[1, 2, 3].map(n => <i key={n} className={n <= etapa ? 'completa' : ''} aria-hidden="true" />)}
              </div>
            )}
            <header className="cabecalho-conta">
              <img src="/icones/cracha.webp" alt="" width="60" height="60" />
              <div>
                <h1 className="title-form" id="titulo-conta" ref={titulo} tabIndex={-1}>
                  {revisao ? 'Confira seus dados' : etapa === 2 ? 'Seu acesso' : pj ? 'Crie a conta da empresa' : 'Crie sua conta pessoal'}
                </h1>
                <p>{orientarCadastro(etapa, pj, mobile)}</p>
              </div>
            </header>

            <div className="campos-conta" hidden={!!revisao}>
              {campos.map(({ nome, titulo, exemplo, tipo, completar, Icone }) => (
                <div className="campo-conta" key={nome} hidden={!mostrarCampo(nome)}>
                  <label htmlFor={nome}>{pj && nome === 'nome' ? 'Nome do responsável' : titulo}</label>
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
                        {visiveis[nome] ? <PiEyeSlashDuotone aria-hidden="true" /> : <PiEyeDuotone aria-hidden="true" />}
                      </button>
                    )}
                  </div>
                  {erros[nome] && <p role="alert" id={nome + '-erro'}>{erros[nome]}</p>}
                </div>
              ))}
              <button className="acao-conta" type="submit">
                {apenasDados ? 'Continuar' : 'Revisar dados'} <PiArrowRightBold aria-hidden="true" />
              </button>
              {etapa === 2 && (
                <button type="button" className="voltar-conta" onClick={() => irParaAcesso(false)}>
                  <PiArrowLeftBold aria-hidden="true" /> Voltar aos dados
                </button>
              )}
            </div>

            {robo.campo}
            {revisao && (
              <>
                <dl className="resumo-conta">
                  <div><dt>Tipo de conta</dt><dd>{pj ? 'Empresa (PJ)' : 'Pessoa física (PF)'}</dd></div>
                  {camposResumo.map(({ nome, titulo }) => (
                    <div key={nome}>
                      <dt>{pj && nome === 'nome' ? 'Nome do responsável' : titulo}</dt>
                      <dd>{revisao[nome]}</dd>
                    </div>
                  ))}
                </dl>
                {falha && <p className="erro-acesso" role="alert">{falha}</p>}
                <button type="submit" className="acao-conta" disabled={enviando}>
                  {enviando ? 'Confirmando…' : pj ? 'Confirmar conta PJ' : 'Confirmar conta'} <PiArrowRightBold aria-hidden="true" />
                </button>
                <button type="button" className="editar-conta" disabled={enviando} onClick={() => {
                  setFalha('')
                  setRevisao(null)
                  if (mobile) irParaAcesso(false)
                  else titulo.current.focus()
                }}>
                  Editar dados <PiPencilSimpleDuotone aria-hidden="true" />
                </button>
              </>
            )}
            <div className="acoes-acesso">
              <p className="acesso-conta">Já é sócio? <a href={login}>{pj ? 'Entrar na conta PJ' : 'Entrar na minha conta'}</a></p>
              {etapa === 1 && <p className="acesso-conta">{pj ? <>Já usa o Teu Sócio Pessoal? <a href="/login-pj">Entre com o mesmo e-mail</a></> : <>É para uma empresa? <a href="/criar-conta-pj">Criar conta PJ</a></>}</p>}
              {!pj && etapa === 1 && <LoginSocial produto="pf" />}
            </div>
          </form>

          <ArteConta />
        </div>
      </div>
    </main>
  )
}
