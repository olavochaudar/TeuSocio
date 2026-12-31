// Monta o e-mail de cada aviso de tarefa. É o mesmo texto na tela e no envio:
// `supabase/functions/correio/mensagem.js` é uma cópia deste arquivo, e um teste confere se as duas são iguais.
export const emailValido = v => typeof v === 'string' && v.length <= 254 && /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\]{2,}$/.test(v)

const RESUMO = 400
const seguro = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
export const umaLinha = v => String(v ?? '').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim()
const porExtenso = data => new Date(data + 'T12:00:00Z').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

// E-mail não é lugar de documento, cartão nem senha: o que tiver esse formato sai coberto.
const cobrir = v => v.replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b|\b(?:\d{4}[ -]){3}\d{4}\b/g, '•••')
  .replace(/\b(senhas?|pin|cvv)(\s*(?:[:=]|é)\s*)\S+/gi, '$1$2•••')

const tipos = {
  atribuida: ['Nova tarefa', 'Você recebeu uma tarefa.'],
  alterada: ['Tarefa alterada', 'Uma tarefa sua mudou. Veja como ficou.'],
  retirada: ['Tarefa retirada', 'Esta tarefa não está mais com você. Não precisa fazer nada.'],
  lembrete: ['Vence amanhã', 'Lembrete: o prazo desta tarefa é amanhã.'],
  atrasada: ['Prazo vencido', 'O prazo desta tarefa passou e ela ainda está em aberto.'],
}
const prioridades = { baixa: 'Baixa', normal: 'Normal', urgente: 'Urgente' }

export function montarAviso({ tipo = 'atribuida', titulo, detalhes, data, hora, prioridade, pessoa, empresa, link }) {
  const [rotulo, abre] = tipos[tipo]
  const nome = cobrir(umaLinha(titulo)), quem = umaLinha(pessoa), casa = umaLinha(empresa) || 'sua empresa'
  const retirada = tipo === 'retirada'
  const inteiro = retirada ? '' : cobrir(String(detalhes ?? '').replace(/\r\n?/g, '\n').trim())
  // Com acesso ao app, o e-mail leva o resumo e o botão. Sem acesso, a pessoa só tem o e-mail, então vai tudo.
  const curto = link && inteiro.length > RESUMO
  const corpo = curto ? inteiro.slice(0, RESUMO).replace(/\s+\S*$/, '') + '…' : inteiro
  const campos = retirada ? [['Empresa', casa]] : [
    ['Prazo', porExtenso(data) + (hora ? ', até as ' + hora.slice(0, 5) : '')],
    ['Prioridade', prioridades[prioridade] || prioridades.normal],
    ['Empresa', casa],
  ]
  const botao = retirada ? '' : link
  const pe = 'Para tirar dúvidas, responda este e-mail.' + (botao ? ' Para abrir a tarefa, entre no Teu Sócio com este mesmo e-mail. A conta é gratuita.' : '') + ' Se você não trabalha em ' + casa + ', ignore esta mensagem.'
  return {
    assunto: (prioridade === 'urgente' && tipo === 'atribuida' ? 'Urgente' : rotulo) + ': ' + nome,
    texto: ['Oi, ' + quem + '!', abre, nome, ...(corpo ? [(curto ? 'Resumo:\n' : 'Detalhes:\n') + corpo] : []), campos.map(([c, v]) => c + ': ' + v).join('\n'),
      ...(botao ? ['Abrir a tarefa: ' + botao] : []), pe].join('\n\n'),
    html: `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:24px 12px;background:#f4f6f1;font-family:Arial,Helvetica,sans-serif;color:#12261d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="padding:18px 28px;background:#00694b;color:#ffffff;font-size:18px;font-weight:bold">${seguro(casa)}</td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 6px;font-size:16px;line-height:1.5">Oi, ${seguro(quem)}! ${abre}</p>
<h1 style="margin:0 0 18px;font-size:23px;line-height:1.3;color:#00694b">${seguro(nome)}</h1>
${corpo ? `<p style="margin:0 0 20px;padding:16px 18px;background:#f4f6f1;border-radius:12px;font-size:16px;line-height:1.6">${seguro(corpo).replace(/\n/g, '<br>')}</p>` : ''}
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:16px;line-height:1.5">${campos.map(([c, v]) => `<tr><td style="padding:4px 18px 4px 0;color:#4c6158;vertical-align:top">${c}</td><td style="padding:4px 0;font-weight:bold">${seguro(v)}</td></tr>`).join('')}</table>
${botao ? `<p style="margin:24px 0 0"><a href="${seguro(botao)}" style="display:inline-block;padding:14px 28px;border-radius:26px;background:#00694b;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none">Abrir a tarefa</a></p>` : ''}
</td></tr>
<tr><td style="padding:16px 28px 22px;border-top:1px solid #e3e9e1;color:#4c6158;font-size:13px;line-height:1.5">${seguro(pe)}<br>Enviado por ${seguro(casa)} pelo Teu Sócio.</td></tr>
</table></td></tr></table></body></html>`,
  }
}
