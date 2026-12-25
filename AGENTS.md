This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npm run lint                # lint (Biome)
npm run typecheck           # typecheck (tsc --noEmit)
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Consistência de UI (obrigatório)

- Antes de criar qualquer ecrã novo: lê os ecrãs e componentes existentes e LISTA quais vais reutilizar. Só depois escreves código.
- Ecrãs de referência:
  • Cartões de quarto e listas: Home (RoomCard, RecentRoomItem) e Guardados.
  • Listas com estado e filtro: "Propostas de reserva" (src/app/my-bookings.tsx) — barra de pesquisa + botão de filtro + etiquetas de estado.
  • Match: interesse dos dois lados (`src/features/match`, etiqueta `MatchStatusBadge`). Sem percentagens.
  • Colegas de casa (`src/features/roommates`): "Quem vive nesta casa" no detalhe do quarto (`ResidentsSection`), com o match do estudante dentro do cartão de cada pessoa (`ResidentMatch`). Só em casas com 2 quartos ou mais (`rooms.houseRooms`, `canHaveResidents`). O senhorio adiciona-as num passo ao publicar ou em `residents/[roomId]`: os dois usam `useHouse` e `HouseResidents`; antes de publicar o id é `new` e tudo fica no rascunho. O anúncio é público: nunca nome, foto, contacto ou uid; género e idade não contam para a compatibilidade. Residentes sem conta em `rooms.residents` (escreve o senhorio, com autorização); com conta em `rooms.linkedResidents` (só o servidor escreve, depois de o estudante confirmar). Cada pessoa tem uma `key` ao acaso, que a liga ao match. Quem é quem fica em `residencies`; género, idade e hábitos em `roommateProfiles`, que só o próprio lê; hábitos de quem não tem conta em `residentHabits`, que só o senhorio lê. Comparam-se no servidor (`compareRoommates`): saem só os temas, nunca as respostas. Mudar a ordem das opções em `questions.ts` muda o significado das respostas guardadas.
  • Formulários: Criar conta (passos com "Passo X de Y", cartões selecionáveis) e Proposta de reserva (campos, data, duração, botão fixo em baixo).
  • Cabeçalhos: botão voltar + título como no Detalhe do quarto.
  • Ações e confirmações: RoomActionsFab, `dialog.*` (src/components/dialog) e `useFeedbackToast`.
  • Diálogos/modais: SÓ o sistema de `src/components/dialog` (visual do "Pedido enviado"). Ver "Feedback ao utilizador" abaixo. Nada de `Modal` próprio nem `Alert.alert`. Folhas de baixo: só `AppSheet`. Formulários: ecrã com `FormScreen`.
  • Navegação: TabBar personalizada (cápsula vermelha no ativo).
- Reutiliza os componentes de components/ui (gluestack) e os de src/features/*/components. Se um componente existente "quase" serve, adiciona-lhe uma prop/variante em vez de criar outro parecido.
- Só tokens do tema (primary #E30A14 e escala, neutros, success/warning/error). Nada de cores, tamanhos, raios ou sombras novos. Mesmos paddings, gaps, raios de canto, sombras e tipografia (Outfit) dos ecrãs de referência.
- Estados sempre presentes e iguais aos existentes: skeleton a carregar, vazio (ilustração/ícone + texto + botão), falha (skeleton + `LoadFailedNotice`), sem resultados.
- Etiquetas de estado com as mesmas cores e forma das de "Propostas de reserva".
- Textos escritos em pt-PT dentro de `t()` (ver "Línguas"), só modo claro, área segura, KeyboardAvoidingView nos formulários.
- No fim de cada ecrã novo: põe lado a lado com o ecrã de referência e lista o que ficou diferente.

## Línguas

- A app está em português e inglês e segue a língua do telemóvel (ou a escolhida em Definições › Agyliza): telemóvel em português → português; qualquer outra → inglês. É lida uma vez, em `src/i18n/setup.ts`.
- Todo o texto visível passa por `t()` de `@/i18n`, escrito em português: `t('Olá, {{name}}', { name })`. A tradução vai em `src/i18n/en.ts`; `npm test` falha se faltar.
- Datas e números: `Intl` com `locale()`, nunca `'pt-PT'` fixo.
- O que se guarda no Firestore fica em português ou por chave e traduz-se ao mostrar: mensagens de sistema com `systemMessageText`, motivo automático com `declineReasonText`, hobbies com `hobbyLabel` e ocupação com `occupationLabel`. Nunca passar por `t()` o que as pessoas escrevem.
- Servidor: as push e os emails vão na língua de quem recebe (`users/{uid}.lang`), com `say(lang, pt, en)` de `functions/src/lang.ts`. O widget tem os textos no próprio ficheiro.
- Textos de permissões do iPhone: `languages/pt.json` e `languages/en.json`.
- Os textos em inglês têm outro comprimento: nada de larguras fixas, e confirma cada ecrã novo nas duas línguas.

## Dados pessoais e contactos

- `users/{uid}` só o próprio lê (email, telemóvel, NIF). O perfil de outra pessoa vem de `useUserProfile` → função `userProfile`, só entre quem tem conversa ou proposta. Um campo novo fica privado até entrar em `functions/src/profiles-core.ts`.
- Tudo se combina no chat: a proposta não pede telemóvel, e anúncio, proposta e "Sobre mim" recusam contactos (`sharesContact`). No chat só se avisa, não se bloqueia.

## Medição (Google Analytics)

- Só com consentimento: `src/features/analytics`. Vem desligado de origem (`react-native` no `firebase.json`), pergunta uma vez (`AnalyticsSetup`) e muda-se em `/privacy-choices`. Na web não mede.
- Ação nova: acrescentar o nome a `EVENTS` e `meta: tracked('nome')` na mutação (regista o sucesso e a falha); fora de mutações, `track()`. Os ecrãs registam-se sozinhos pela rota.
- Nunca nomes, emails, ids, moradas, hábitos nem texto escrito pelas pessoas: só escolhas fechadas e números. Medir mais do que isto obriga a subir `CONSENT_VERSION` e a rever a Política de Privacidade.

## Feedback ao utilizador

Componentes em `src/components/dialog` e `src/components/feedback`. Catálogo com todas as variantes em `/dev/dialogs` (só `__DEV__`, link no fim do Perfil).

**Notificação com a app aberta**: `NotificationBanner` (`src/features/notifications`), só para push recebidas. O aviso do ecrã bloqueado é do sistema e não se estiliza.

**Avisos para todos**: criar um documento em `announcements` na consola do Firestore com `title` e `body` (`titleEn` e `bodyEn` para quem tem a app em inglês; `onlyEmail` para testar só com uma conta). `onAnnouncementCreated` guarda-o no ecrã Notificações de cada utilizador e envia a push. As campanhas do Cloud Messaging não ficam guardadas na app.

**Regra: poucas janelas, sempre do mesmo tamanho.** Antes de abrir uma, escolhe pela ordem:

1. **Correu bem, ou é uma informação curta** → toast (`useFeedbackToast`) e segue para o ecrã certo. Nada de janela a dizer "enviado".
2. **Desfaz-se com um toque** (pausar, marcar como arrendado, desbloquear, retirar interesse) → faz logo e mostra o toast, sem perguntar.
3. **Tem campos para preencher** (visita, denúncia, apagar conta) → ecrã com `FormScreen` (`src/components/navigation`), nunca uma janela.
4. **Menu de opções de um elemento** ("…") → `DropdownMenu` junto ao botão.
5. **Lista ou leitura longa** (países, moradores, menu) → `AppSheet` (`src/components/sheet`), sempre com 80 % do ecrã; `size="menu"` só para duas ou três opções.
6. **Só o que sobra** → `dialog.*`: apagar, bloquear, recusar, terminar sessão, permissões, erros e carregamentos longos.

**Diálogo (`dialog.*`)**: todos com a mesma largura e altura (`CARD_HEIGHT` em `AppDialog`), botões no fundo; tocar fora fecha. Texto até três linhas. Ícone, título, texto e até 2 botões (principal + link secundário).

- `dialog.success`: só quando há uma escolha a seguir ("É um match!" → abrir conversa). O resto é toast.
- `dialog.error`: falhou e o utilizador tem de saber. Para erros de ações usa `dialog.fromError(error, { title, onRetry })`: traduz o erro e, sem rede, mostra "Sem ligação" com "Tentar de novo".
- `dialog.warning`: atenção sem ser erro (permissão negada).
- `dialog.info`: convite (ativar notificações, "Inicia sessão para continuar").
- `dialog.confirm`: só antes do que não se desfaz; `destructive: true` para apagar, recusar, bloquear, descartar, terminar sessão; `input` para um campo opcional de uma linha (motivo).
- `dialog.loading`: bloqueante, só para operações longas que não podem ser interrompidas a meio (publicar com barra de progresso e "Cancelar envio", apagar conta). Fecha-se sempre com `handle.close()`.
- `dialog.permission`: permissão recusada (fotos, localização); abre as Definições do telemóvel.
- Autenticação e palavra-passe: usa `showAuthError(error, { title })` e `showResetEmailSent` (`src/features/auth/auth-dialogs.ts`), nunca `dialog.error` direto.
- Dá sempre um `icon` que mostre o assunto (lixo, chave, calendário, email…). A cor vem do tipo: verde = concluído, âmbar = atenção, vermelho escuro = erro ou destrutivo, rosa = convite ou pergunta.
- `detail` põe um dado em destaque (ex.: o email); `onSecondary` corre só se carregar no link secundário.

**Toast leve (`useFeedbackToast`)**: tudo o que correu bem e as informações curtas, sem botões, 2,5 s: "Guardado", "Proposta enviada", "Quarto publicado", "Visita marcada". Nunca para erros.

**Skeleton (`src/components/feedback/skeletons`)**: só no primeiro carregamento (`isPending` sem dados), com a forma do conteúdo real (RoomCard, RoomDetail, ConversationRow, Message, BookingCard, Profile). Em refetch mantém os dados e mostra só `RefetchIndicator`. Peças novas usam o `Skeleton` base.

**Imagens**: `AppImage` (fundo neutro, transição 200 ms, ícone se falhar), nunca `Image` do expo-image para fotos de quartos.

**Falha a carregar**: sem dados, o ecrã fica com os skeletons e `LoadFailedNotice` por cima ("Não foi possível carregar · Tentar de novo"); nos detalhes, `DetailLoading` (com botão voltar). A app volta a tentar sozinha (15 s e quando a rede volta). "Não encontrado" só com `isFinalError`. Condição de carregamento: `data === undefined`, nunca `isPending`. Leituras de listas com `getDocsFromServer` e `onSnapshot` com `isUnknownEmpty` (sem rede o Firestore devolve vazio sem erro).

**Rede**: `NetworkBanner` (sem ligação / ligação restabelecida) está no `_layout`. As mutações falham logo offline (`assertOnline` no `MutationCache`); trata sempre `onError` com `dialog.fromError`. Usa `mutateAsync` quando o ecrã pode desmontar ou quando há várias chamadas seguidas (ex.: chat).
