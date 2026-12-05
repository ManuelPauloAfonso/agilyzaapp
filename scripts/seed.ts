/**
 * Seed do projeto Firebase agyliza-app.
 *
 * Cria (idempotentemente) 4 contas de teste no Auth + Firestore e 12 quartos.
 *
 * Execução:
 *   GOOGLE_APPLICATION_CREDENTIALS=/caminho/para/service-account.json npx tsx scripts/seed.ts
 *
 * O ficheiro da service account deve ficar FORA do repositório.
 */
import { resolve } from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { type Auth, getAuth } from 'firebase-admin/auth';
import { type Firestore, getFirestore, Timestamp } from 'firebase-admin/firestore';

const PROJECT_ID = 'agyliza-app';
const PASSWORD = 'Teste1234!';

let auth: Auth;
let db: Firestore;

// ---------------------------------------------------------------------------
// Tipos locais (espelham src/features/users/schemas.ts e rooms/schemas.ts)
// ---------------------------------------------------------------------------

type AccountType = 'student' | 'landlord';
type LandlordType = 'individual' | 'property_manager';
type StudentType = 'national' | 'international';
type RoomType = 'single' | 'double' | 'studio' | 't1';
type OwnerType = 'individual' | 'property_manager';
type RoomStatus = 'available' | 'rented' | 'paused';

interface SeedUser {
  uid: string;
  email: string;
  name: string;
  accountType: AccountType;
  onboardingCompleted: boolean;
  photoURL?: string | null;
  landlordType?: LandlordType;
  companyName?: string;
  nif?: string;
  studentType?: StudentType;
  country?: string;
}

interface SeedRoom {
  id: string;
  ownerUid: string;
  ownerName: string;
  ownerPhotoURL: string | null;
  ownerType: OwnerType;
  title: string;
  description: string;
  city: 'Évora' | 'Lisboa';
  area: string;
  lat: number;
  lng: number;
  pricePerMonth: number;
  billsIncluded: boolean;
  roomType: RoomType;
  furnished: boolean;
  privateBathroom: boolean;
  floor: number;
  availableFrom: string; // ISO date
  status: RoomStatus;
}

// ---------------------------------------------------------------------------
// Credenciais
// ---------------------------------------------------------------------------

function loadApp() {
  const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!credentialPath) {
    throw new Error(
      'GOOGLE_APPLICATION_CREDENTIALS não está definido.\n' +
        'Aponta para o ficheiro JSON da service account (fora do repositório):\n' +
        '  GOOGLE_APPLICATION_CREDENTIALS=/caminho/service-account.json npx tsx scripts/seed.ts',
    );
  }

  const existing = getApps();
  const app =
    existing.length > 0
      ? existing[0]
      : initializeApp({
          credential: cert(resolve(credentialPath)),
          projectId: PROJECT_ID,
        });

  auth = getAuth(app);
  db = getFirestore(app);
  return app;
}

// ---------------------------------------------------------------------------
// Dados de teste
// ---------------------------------------------------------------------------

const PHOTO = (seed: string) => `https://picsum.photos/seed/${seed}/800/600`;

const users: SeedUser[] = [
  {
    uid: 'seed-landlord-individual',
    email: 'senhorio.individual@agyliza.test',
    name: 'Ana Silva',
    accountType: 'landlord',
    onboardingCompleted: true,
    photoURL: PHOTO('ana-silva'),
    landlordType: 'individual',
  },
  {
    uid: 'seed-landlord-gestor',
    email: 'senhorio.gestor@agyliza.test',
    name: 'Casa Évora Lda',
    accountType: 'landlord',
    onboardingCompleted: true,
    photoURL: PHOTO('casa-evora'),
    landlordType: 'property_manager',
    companyName: 'Casa Évora Lda',
    nif: '509123456',
  },
  {
    uid: 'seed-student-nacional',
    email: 'estudante.nacional@agyliza.test',
    name: 'João Costa',
    accountType: 'student',
    onboardingCompleted: true,
    studentType: 'national',
  },
  {
    uid: 'seed-student-internacional',
    email: 'estudante.internacional@agyliza.test',
    name: 'Lucas Pereira',
    accountType: 'student',
    onboardingCompleted: true,
    studentType: 'international',
    country: 'Brasil',
  },
];

const ANA = users[0];
const CASA = users[1];

const rooms: SeedRoom[] = [
  // --- Ana Silva (senhorio individual) ---
  {
    id: 'ana-evora-centro',
    ownerUid: ANA.uid,
    ownerName: ANA.name,
    ownerPhotoURL: ANA.photoURL ?? null,
    ownerType: 'individual',
    title: 'Quarto individual no centro histórico de Évora',
    description:
      'Quarto individual luminoso no coração de Évora, a poucos minutos da Praça do Giraldo e da Universidade. Inclui secretária, roupeiro e acesso à cozinha equipada partilhada.',
    city: 'Évora',
    area: 'Centro Histórico, Évora',
    lat: 38.5714,
    lng: -7.9096,
    pricePerMonth: 350,
    billsIncluded: true,
    roomType: 'single',
    furnished: true,
    privateBathroom: true,
    floor: 2,
    availableFrom: '2027-01-05',
    status: 'available',
  },
  {
    id: 'ana-evora-malagueira',
    ownerUid: ANA.uid,
    ownerName: ANA.name,
    ownerPhotoURL: ANA.photoURL ?? null,
    ownerType: 'individual',
    title: 'Quarto duplo perto da Universidade de Évora',
    description:
      'Quarto duplo espaçoso junto ao polo universitário da Malagueira, ideal para partilhar. Cama de casal, varanda e casa de banho partilhada com outro quarto.',
    city: 'Évora',
    area: 'Malagueira, Évora',
    lat: 38.5549,
    lng: -7.9252,
    pricePerMonth: 420,
    billsIncluded: true,
    roomType: 'double',
    furnished: true,
    privateBathroom: false,
    floor: 1,
    availableFrom: '2027-01-15',
    status: 'available',
  },
  {
    id: 'ana-evora-horta',
    ownerUid: ANA.uid,
    ownerName: ANA.name,
    ownerPhotoURL: ANA.photoURL ?? null,
    ownerType: 'individual',
    title: 'Quarto económico na Horta das Figueiras',
    description:
      'Quarto individual económico numa zona tranquila, com todas as despesas incluídas. Casa de banho partilhada e cozinha comum totalmente equipada.',
    city: 'Évora',
    area: 'Horta das Figueiras, Évora',
    lat: 38.565,
    lng: -7.9137,
    pricePerMonth: 300,
    billsIncluded: true,
    roomType: 'single',
    furnished: false,
    privateBathroom: false,
    floor: 1,
    availableFrom: '2027-01-10',
    status: 'available',
  },
  {
    id: 'ana-lisboa-areeiro',
    ownerUid: ANA.uid,
    ownerName: ANA.name,
    ownerPhotoURL: ANA.photoURL ?? null,
    ownerType: 'individual',
    title: 'Quarto individual mobilado no Areeiro',
    description:
      'Quarto individual mobilado no Areeiro, bem servido de transportes e comércio. Casa de banho privativa e despesas incluídas no preço.',
    city: 'Lisboa',
    area: 'Areeiro, Lisboa',
    lat: 38.7425,
    lng: -9.1333,
    pricePerMonth: 450,
    billsIncluded: true,
    roomType: 'single',
    furnished: true,
    privateBathroom: true,
    floor: 4,
    availableFrom: '2027-01-08',
    status: 'available',
  },
  {
    id: 'ana-lisboa-alameda',
    ownerUid: ANA.uid,
    ownerName: ANA.name,
    ownerPhotoURL: ANA.photoURL ?? null,
    ownerType: 'individual',
    title: 'Quarto duplo junto à Alameda e ao Técnico',
    description:
      'Quarto duplo junto à Alameda, a 5 minutos do Instituto Superior Técnico. Casa de banho partilhada e cozinha equipada, ideal para estudantes.',
    city: 'Lisboa',
    area: 'Alameda, Lisboa',
    lat: 38.7373,
    lng: -9.1342,
    pricePerMonth: 520,
    billsIncluded: true,
    roomType: 'double',
    furnished: true,
    privateBathroom: false,
    floor: 2,
    availableFrom: '2027-01-20',
    status: 'available',
  },
  {
    id: 'ana-lisboa-arroios',
    ownerUid: ANA.uid,
    ownerName: ANA.name,
    ownerPhotoURL: ANA.photoURL ?? null,
    ownerType: 'individual',
    title: 'Quarto individual económico em Arroios',
    description:
      'Quarto individual em Arroios, numa zona multicultural cheia de vida. Casa de banho privativa e despesas incluídas, a um preço acessível.',
    city: 'Lisboa',
    area: 'Arroios, Lisboa',
    lat: 38.7332,
    lng: -9.1346,
    pricePerMonth: 250,
    billsIncluded: true,
    roomType: 'single',
    furnished: false,
    privateBathroom: true,
    floor: 1,
    availableFrom: '2027-01-12',
    status: 'available',
  },

  // --- Casa Évora Lda (senhorio gestor de imóveis) ---
  {
    id: 'casa-evora-se-studio',
    ownerUid: CASA.uid,
    ownerName: CASA.name,
    ownerPhotoURL: CASA.photoURL ?? null,
    ownerType: 'property_manager',
    title: 'Estúdio mobilado junto à Sé de Évora',
    description:
      'Estúdio totalmente mobilado com kitchenette e casa de banho privativa, a dois passos da Sé. Perfeito para quem procura independência no centro.',
    city: 'Évora',
    area: 'Sé, Évora',
    lat: 38.5707,
    lng: -7.9088,
    pricePerMonth: 520,
    billsIncluded: false,
    roomType: 'studio',
    furnished: true,
    privateBathroom: true,
    floor: 0,
    availableFrom: '2027-02-01',
    status: 'available',
  },
  {
    id: 'casa-evora-centro-t1',
    ownerUid: CASA.uid,
    ownerName: CASA.name,
    ownerPhotoURL: CASA.photoURL ?? null,
    ownerType: 'property_manager',
    title: 'T1 renovado no centro histórico de Évora',
    description:
      'T1 renovado com sala e kitchenette, quarto separado e casa de banho privativa. A poucos passos do Templo de Diana e da Praça do Giraldo.',
    city: 'Évora',
    area: 'Centro Histórico, Évora',
    lat: 38.5714,
    lng: -7.9096,
    pricePerMonth: 550,
    billsIncluded: false,
    roomType: 't1',
    furnished: true,
    privateBathroom: true,
    floor: 3,
    availableFrom: '2027-01-15',
    status: 'available',
  },
  {
    id: 'casa-evora-bacelo',
    ownerUid: CASA.uid,
    ownerName: CASA.name,
    ownerPhotoURL: CASA.photoURL ?? null,
    ownerType: 'property_manager',
    title: 'Quarto duplo moderno no Bacelo',
    description:
      'Quarto duplo moderno na zona do Bacelo, com roupeiro embutido e casa de banho partilhada. Ambiente calmo, perto de supermercados e transportes.',
    city: 'Évora',
    area: 'Bacelo, Évora',
    lat: 38.574,
    lng: -7.8975,
    pricePerMonth: 400,
    billsIncluded: true,
    roomType: 'double',
    furnished: true,
    privateBathroom: false,
    floor: 2,
    availableFrom: '2027-01-25',
    status: 'available',
  },
  {
    id: 'casa-lisboa-saldanha-studio',
    ownerUid: CASA.uid,
    ownerName: CASA.name,
    ownerPhotoURL: CASA.photoURL ?? null,
    ownerType: 'property_manager',
    title: 'Estúdio moderno no coração do Saldanha',
    description:
      'Estúdio moderno no coração do Saldanha, com kitchenette e casa de banho privativa. Acesso rápido ao metro e a toda a cidade.',
    city: 'Lisboa',
    area: 'Saldanha, Lisboa',
    lat: 38.7335,
    lng: -9.1455,
    pricePerMonth: 550,
    billsIncluded: false,
    roomType: 'studio',
    furnished: true,
    privateBathroom: true,
    floor: 5,
    availableFrom: '2027-02-01',
    status: 'available',
  },
  {
    id: 'casa-lisboa-alameda-t1',
    ownerUid: CASA.uid,
    ownerName: CASA.name,
    ownerPhotoURL: CASA.photoURL ?? null,
    ownerType: 'property_manager',
    title: 'T1 mobilado perto do IST (Alameda)',
    description:
      'T1 mobilado a poucos passos do Instituto Superior Técnico. Quarto separado, sala com kitchenette e casa de banho privativa.',
    city: 'Lisboa',
    area: 'Alameda, Lisboa',
    lat: 38.7373,
    lng: -9.1342,
    pricePerMonth: 540,
    billsIncluded: false,
    roomType: 't1',
    furnished: true,
    privateBathroom: true,
    floor: 3,
    availableFrom: '2027-01-18',
    status: 'available',
  },
  {
    id: 'casa-lisboa-campo-pequeno',
    ownerUid: CASA.uid,
    ownerName: CASA.name,
    ownerPhotoURL: CASA.photoURL ?? null,
    ownerType: 'property_manager',
    title: 'Quarto duplo junto ao Campo Pequeno',
    description:
      'Quarto duplo junto ao Campo Pequeno, bem servido por metro e autocarros. Casa de banho partilhada e cozinha equipada no apartamento.',
    city: 'Lisboa',
    area: 'Campo Pequeno, Lisboa',
    lat: 38.741,
    lng: -9.145,
    pricePerMonth: 470,
    billsIncluded: true,
    roomType: 'double',
    furnished: true,
    privateBathroom: false,
    floor: 1,
    availableFrom: '2027-01-22',
    status: 'available',
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Cria/atualiza o utilizador no Auth de forma idempotente (uid fixo). */
async function upsertAuthUser(uid: string, email: string, displayName: string) {
  try {
    await auth.updateUser(uid, {
      email,
      emailVerified: true,
      password: PASSWORD,
      displayName,
    });
    return 'atualizado' as const;
  } catch (err) {
    if ((err as { code?: string }).code === 'auth/user-not-found') {
      await auth.createUser({
        uid,
        email,
        emailVerified: true,
        password: PASSWORD,
        displayName,
      });
      return 'criado' as const;
    }
    throw err;
  }
}

/** Escreve um documento preservando o `createdAt` em execuções repetidas. */
async function setDocPreservingCreatedAt(path: string, data: Record<string, unknown>) {
  const ref = db.doc(path);
  const exists = (await ref.get()).exists;
  const { createdAt, ...rest } = data;
  await ref.set(exists ? rest : data, { merge: true });
}

function userProfile(user: SeedUser): Record<string, unknown> {
  const base = {
    name: user.name,
    email: user.email,
    onboardingCompleted: user.onboardingCompleted,
    accountType: user.accountType,
  };

  if (user.accountType === 'landlord') {
    return {
      ...base,
      ...(user.photoURL ? { photoURL: user.photoURL } : {}),
      landlordType: user.landlordType,
      ...(user.companyName ? { companyName: user.companyName } : {}),
      ...(user.nif ? { nif: user.nif } : {}),
    };
  }

  return {
    ...base,
    studentType: user.studentType,
    ...(user.country ? { country: user.country } : {}),
  };
}

function roomDoc(room: SeedRoom): Record<string, unknown> {
  return {
    ownerId: room.ownerUid,
    ownerName: room.ownerName,
    ownerPhotoURL: room.ownerPhotoURL,
    ownerType: room.ownerType,
    title: room.title,
    description: room.description,
    city: room.city,
    area: room.area,
    approxLocation: { lat: room.lat, lng: room.lng },
    pricePerMonth: room.pricePerMonth,
    billsIncluded: room.billsIncluded,
    roomType: room.roomType,
    furnished: room.furnished,
    privateBathroom: room.privateBathroom,
    floor: room.floor,
    availableFrom: Timestamp.fromDate(new Date(`${room.availableFrom}T00:00:00Z`)),
    photos: [PHOTO(room.id), PHOTO(`${room.id}-2`), PHOTO(`${room.id}-3`)],
    rules: [],
    status: room.status,
    createdAt: Timestamp.now(),
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  loadApp();

  console.log(`\n🚀 A criar dados de teste no projeto ${PROJECT_ID}...\n`);

  const userResults: { user: SeedUser; action: 'criado' | 'atualizado' }[] = [];

  for (const user of users) {
    const action = await upsertAuthUser(user.uid, user.email, user.name);
    await setDocPreservingCreatedAt(`users/${user.uid}`, userProfile(user));
    userResults.push({ user, action });
  }

  for (const room of rooms) {
    await setDocPreservingCreatedAt(`rooms/${room.id}`, roomDoc(room));
  }

  // --- Resumo ---
  console.log('✅ Seed concluído.\n');
  console.log(`👤 Contas (palavra-passe: ${PASSWORD})\n`);

  const label = (u: SeedUser) =>
    u.accountType === 'landlord'
      ? u.landlordType === 'property_manager'
        ? 'senhorio gestor de imóveis'
        : 'senhorio individual'
      : u.studentType === 'international'
        ? `estudante internacional (${u.country ?? '—'})`
        : 'estudante nacional';

  for (const { user, action } of userResults) {
    console.log(
      `  ${action === 'criado' ? '🆕' : '♻️ '} ${user.name.padEnd(20)} ${user.email.padEnd(36)} ${label(user)}`,
    );
  }

  console.log(`\n🏠 Quartos (${rooms.length})\n`);

  const fmtPrice = (v: number) => `${v}€/mês`;
  for (const room of rooms) {
    const owner = room.ownerType === 'property_manager' ? 'Casa Évora' : 'Ana Silva';
    console.log(
      `  • ${room.id.padEnd(26)} ${fmtPrice(room.pricePerMonth).padStart(9)}  ${room.city.padEnd(6)} ${room.area.padEnd(26)} ${owner}`,
    );
  }

  console.log('');
}

main().catch((err) => {
  console.error('\n❌ Erro ao executar o seed:\n', err);
  process.exitCode = 1;
});
