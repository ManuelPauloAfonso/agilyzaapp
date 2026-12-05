# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- Lint and format with [Biome](https://biomejs.dev/): run `npm run lint` (check) or `npm run lint:fix` (format + fix)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Dados de teste

O projeto inclui um script de seed (`scripts/seed.ts`, Node + `firebase-admin`) que popula o projeto Firebase `agyliza-app` com contas e quartos de teste. É idempotente: usa IDs fixos e pode correr várias vezes sem duplicar.

### Pré-requisitos

Um ficheiro JSON de **service account** do Firebase, mantido **fora do repositório**. O caminho é lido através da variável de ambiente `GOOGLE_APPLICATION_CREDENTIALS`.

```bash
GOOGLE_APPLICATION_CREDENTIALS=/caminho/para/service-account.json npx tsx scripts/seed.ts
# ou, em alternativa:
GOOGLE_APPLICATION_CREDENTIALS=/caminho/para/service-account.json npm run seed
```

> O padrão `*service-account*.json` já está no `.gitignore` — nunca faças commit da service account.

### Contas criadas

Palavra-passe de todas: `Teste1234!`

| Nome           | Email                                | Tipo                       |
| -------------- | ------------------------------------ | -------------------------- |
| Ana Silva      | senhorio.individual@agyliza.test     | Senhorio individual        |
| Casa Évora Lda | senhorio.gestor@agyliza.test         | Senhorio gestor de imóveis |
| João Costa     | estudante.nacional@agyliza.test      | Estudante nacional         |
| Lucas Pereira  | estudante.internacional@agyliza.test | Estudante internacional    |

### Quartos

São criados 12 quartos realistas em Évora e Lisboa (6 de cada senhorio), com preços entre 250 € e 550 €/mês, fotos via `https://picsum.photos` e coordenadas aproximadas das zonas reais.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
