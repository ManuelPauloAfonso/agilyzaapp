# Emails da Agilyza (Cloud Functions)

Funções em `europe-west1` que enviam todos os emails pela Resend, de
`Agilyza <noreply@agilyza.pt>` com resposta para `hello@agilyza.pt`. Substituem o
worker da Cloudflare (`worker/`, que fica no repositório mas deixa de ser usado).

| Função                   | Tipo                          | Email                                                             |
| ------------------------ | ----------------------------- | ----------------------------------------------------------------- |
| `sendVerificationEmail`  | callable (com sessão)         | Confirma o teu email                                              |
| `sendPasswordResetEmail` | callable (pública)            | Redefinir palavra-passe                                           |
| `requestEmailChange`     | callable (sessão recente)     | Confirma o teu novo email (o aviso ao email antigo é do Firebase) |
| `onBookingWritten`       | Firestore `bookings/{id}`     | Novo pedido (senhorio) · Pedido aceite/recusado (estudante)       |
| `sendUnreadDigest`       | todos os dias às 19h (Lisboa) | Mensagens por ler                                                 |

Os links de conta são gerados com `firebase-admin`. As notificações respeitam
`users/{uid}.notificationPrefs` (`bookings` / `messages`), os bloqueios e só vão
para emails confirmados. Os limites de pedidos ficam em `emailLimits/` (sem acesso
pelas regras); opcionalmente, ativar uma política TTL no campo `expireAt`.

## Modelos

`emails/confirmar-email.html` e `emails/redefinir-palavra-passe.html` são os do
worker, sem alterações. Os emails novos usam `emails/layout.html` (o mesmo design);
`npm test` verifica que o layout reproduz os modelos originais. Para os ver:

```bash
npm run preview   # escreve preview/*.html e *.txt
```

## Publicar (precisa do plano Blaze)

```bash
cd functions && npm install
firebase functions:secrets:set RESEND_API_KEY
firebase deploy --only functions
```

A app chama as funções e, se falharem, usa o envio do próprio Firebase.

## Links para a app

Todos os links (emails e `data.url` das push) usam `https://agilyza.pt/app/...`
(`appLink` em `src/config.ts`). Com a app instalada, o iPhone abre-a no ecrã
certo (Universal Links); sem a app, o site mostra "Abrir na Agilyza".

- Publicar primeiro o site (repositório `agilyza`): tem o
  `apple-app-site-association`, a página `/app/*` e as imagens `email/`.
- Click tracking da Resend **desligado** no domínio `agilyza.pt`: senão os links
  passam por um domínio da Resend e a app não abre.
- Os links de ação do Firebase (confirmar email, repor palavra-passe) são
  reescritos para `https://agilyza.pt/app/auth/acao` (`authActionLink`). Para os
  emails do próprio Firebase (alternativa), mudar na consola: Authentication →
  Templates → editar → "Customize action URL" → `https://agilyza.pt/app/auth/acao`.
- `hosting/abrir/` fica para os emails antigos (`agyliza-app.web.app/abrir/?p=`).
