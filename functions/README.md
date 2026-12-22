# Emails da Agilyza (Cloud Functions)

Funções em `europe-west1` que enviam todos os emails pela Resend, de
`Agilyza <noreply@agilyza.pt>` com resposta para `hello@agilyza.pt`. Substituem o
worker da Cloudflare (`worker/`, que fica no repositório mas deixa de ser usado).

| Função | Tipo | Email |
| --- | --- | --- |
| `sendVerificationEmail` | callable (com sessão) | Confirma o teu email |
| `sendPasswordResetEmail` | callable (pública) | Redefinir palavra-passe |
| `requestEmailChange` | callable (sessão recente) | Confirma o teu novo email (o aviso ao email antigo é do Firebase) |
| `onBookingWritten` | Firestore `bookings/{id}` | Novo pedido (senhorio) · Pedido aceite/recusado (estudante) |
| `sendUnreadDigest` | todos os dias às 19h (Lisboa) | Mensagens por ler |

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
firebase deploy --only functions,hosting   # hosting: página /abrir/ dos botões
```

A app chama as funções e, se falharem, usa o envio do próprio Firebase.
