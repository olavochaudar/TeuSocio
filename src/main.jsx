import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import './styles/global.css'
import './styles/variaveis.css'
import './styles/responsive.css'

// Depois de uma atualização do site, uma aba antiga pode pedir um arquivo que não existe mais.
// Recarrega uma vez para buscar a versão nova.
window.addEventListener('vite:preloadError', evento => {
  const ultima = Number(sessionStorage.getItem('teusocio:recarga'))
  if (Date.now() - ultima < 60000) return
  evento.preventDefault()
  sessionStorage.setItem('teusocio:recarga', String(Date.now()))
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
