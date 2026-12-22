# Emails da Agilyza

Cloudflare Worker que envia os emails de conta com os nossos modelos (`emails/`), pelo Resend.
Substitui as Cloud Functions, que exigem o plano pago do Firebase.

- `POST /verify` — confirmar email (exige sessão: `Authorization: Bearer <idToken>`)
- `POST /reset` — repor palavra-passe (`{ "email": "…" }`)

Se responder com erro, a app usa o envio do próprio Firebase (`src/features/auth/email-sender.ts`).
`emails/email-alterado.html` ainda não é usado: a app não permite mudar de email.

## Publicar

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put FIREBASE_SERVICE_ACCOUNT < caminho/da/conta-de-servico.json
npm run deploy
```

Depois, `EXPO_PUBLIC_EMAIL_API_URL` (no `.env` da app) = endereço do Worker, sem `/` no fim.
Com o domínio verificado no Resend, mudar `EMAIL_FROM` em `wrangler.jsonc` e publicar de novo.
