# Ativar o acesso ao Teu Sócio

## 1. Conectar o Supabase

Abra seu projeto no [painel do Supabase](https://supabase.com/dashboard). Em Connect, copie a URL e a chave pública de publicação. Consulte o [guia de chaves](https://supabase.com/docs/guides/getting-started/api-keys).

Copie `.env.example` para `.env.local` na raiz do projeto e preencha os dois valores. No Netlify, configure as mesmas variáveis no ambiente de build do site.

```dotenv
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_SUBSTITUA
```

O navegador recebe tudo que começa com `VITE_`. Mantenha as chaves secretas, a chave service_role e os segredos dos provedores fora do React. Reinicie o servidor Vite após editar o arquivo. Para atualizar o Netlify, faça um novo build depois de configurar o ambiente.

## 2. Liberar os retornos do aplicativo

Em Authentication → URL Configuration, defina o Site URL como `https://teusocio.netlify.app` e adicione os endereços abaixo à [lista de redirecionamentos](https://supabase.com/docs/guides/auth/redirect-urls).

- `https://teusocio.netlify.app/auth/callback`
- `http://localhost:5173/auth/callback` para o servidor local. Ajuste a porta se o Vite usar outra.

Mantenha a regra existente em `public/_redirects` para que o Netlify abra o React nessa rota.

Em Authentication → Providers, habilite Email e o cadastro de novos usuários. Com a confirmação por e-mail ativada, abra o link no mesmo navegador que iniciou o cadastro para completar o [fluxo PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow). Se abrir em outro dispositivo, volte à tela de entrada e tente entrar com o e-mail confirmado.

## 3. Habilitar as redes sociais

Nos portais dos provedores, registre a URL de retorno **do Supabase** exibida na configuração de cada provedor, normalmente `https://SEU-PROJETO.supabase.co/auth/v1/callback`. Depois salve os identificadores e segredos de cada aplicativo no painel do Supabase e habilite o provedor.

- [Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) — configure o cliente OAuth para aplicativo web.
- [Facebook](https://supabase.com/docs/guides/auth/social-sign-in/auth-facebook) — configure Facebook Login no Meta for Developers e libere o app para os usuários pretendidos.
- [Apple](https://supabase.com/docs/guides/auth/social-sign-in/auth-apple) — configure o Services ID e a chave de assinatura no Apple Developer. Renove o segredo OAuth a cada seis meses.

## 4. Conferir o fluxo

1. Execute `npm run dev`, abra `/criar-conta` e use um endereço de teste que você controla.
2. Revise, edite e confirme. Confira o usuário em Authentication → Users. O cadastro por e-mail salva nome e celular como metadados, sem verificar o número.
3. Se necessário, abra o link enviado por e-mail. Teste sair, entrar novamente e recarregar a página.
4. Faça uma entrada e um cancelamento com cada provedor. Uma nova entrada social pode criar um usuário sem celular e sem nome completo.
5. Repita no domínio publicado. Após o acesso, o aplicativo exibe a conta conectada e o botão de saída.
