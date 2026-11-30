import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const demoAnimals = [
  // 6 Disponíveis
  { name: 'Thor', species: 'DOG', breed: 'Labrador', approxAgeMonths: 24, size: 'LARGE', sex: 'MALE', entryDate: '2026-10-01', status: 'AVAILABLE' },
  { name: 'Luna', species: 'CAT', breed: 'Siamês', approxAgeMonths: 12, size: 'SMALL', sex: 'FEMALE', entryDate: '2026-10-05', status: 'AVAILABLE' },
  { name: 'Bob', species: 'DOG', breed: 'Vira-lata', approxAgeMonths: 36, size: 'MEDIUM', sex: 'MALE', entryDate: '2026-10-10', status: 'AVAILABLE' },
  { name: 'Mia', species: 'CAT', breed: null, approxAgeMonths: 6, size: 'SMALL', sex: 'FEMALE', entryDate: '2026-10-15', status: 'AVAILABLE' },
  { name: 'Rex', species: 'DOG', breed: 'Pastor Alemão', approxAgeMonths: 48, size: 'LARGE', sex: 'MALE', entryDate: '2026-10-20', status: 'AVAILABLE' },
  { name: 'Pipoca', species: 'OTHER', breed: 'Coelho', approxAgeMonths: 8, size: 'SMALL', sex: 'FEMALE', entryDate: '2026-10-25', status: 'AVAILABLE' },

  // 3 Em tratamento
  { name: 'Max', species: 'DOG', breed: 'Pitbull', approxAgeMonths: 30, size: 'LARGE', sex: 'MALE', entryDate: '2026-09-15', status: 'IN_TREATMENT' },
  { name: 'Nina', species: 'CAT', breed: 'Persa', approxAgeMonths: 18, size: 'MEDIUM', sex: 'FEMALE', entryDate: '2026-09-20', status: 'IN_TREATMENT' },
  { name: 'Toby', species: 'DOG', breed: 'Beagle', approxAgeMonths: 15, size: 'MEDIUM', sex: 'MALE', entryDate: '2026-09-25', status: 'IN_TREATMENT' },

  // 3 Adotados
  { name: 'Mel', species: 'DOG', breed: 'Golden Retriever', approxAgeMonths: 36, size: 'LARGE', sex: 'FEMALE', entryDate: '2026-08-01', status: 'ADOPTED', adoptionDate: '2026-09-01' },
  { name: 'Simba', species: 'CAT', breed: 'Maine Coon', approxAgeMonths: 24, size: 'LARGE', sex: 'MALE', entryDate: '2026-08-10', status: 'ADOPTED', adoptionDate: '2026-09-10' },
  { name: 'Lola', species: 'DOG', breed: 'Poodle', approxAgeMonths: 60, size: 'SMALL', sex: 'FEMALE', entryDate: '2026-08-15', status: 'ADOPTED', adoptionDate: '2026-09-15' },
];

async function main() {
  console.log('🌱 Iniciando seed de demonstração...');

  // Create demo user (idempotent)
  const passwordHash = await bcrypt.hash('senha12345678', 10);
  const user = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: {
      name: 'Administrador Demo',
      email: 'admin@demo.com',
      passwordHash,
      role: 'VOLUNTEER',
    },
  });

  // Check if seed already ran
  const existingCount = await prisma.animal.count();
  if (existingCount > 0) {
    console.log(`⚠️  Já existem ${existingCount} animais no banco. Seed ignorado (sem duplicar).`);
    return;
  }

  for (const data of demoAnimals) {
    const animal = await prisma.animal.create({
      data: {
        name: data.name,
        species: data.species,
        breed: data.breed,
        approxAgeMonths: data.approxAgeMonths,
        size: data.size,
        sex: data.sex,
        entryDate: data.entryDate,
        status: data.status,
        adoptionDate: data.status === 'ADOPTED' ? (data as any).adoptionDate : null,
        createdById: user.id,
      },
    });

    // ENTRY movement for all animals
    await prisma.movement.create({
      data: {
        animalId: animal.id,
        type: 'ENTRY',
        toStatus: 'AVAILABLE',
        date: data.entryDate,
        userId: user.id,
      },
    });

    // Status change movement for IN_TREATMENT animals
    if (data.status === 'IN_TREATMENT') {
      await prisma.movement.create({
        data: {
          animalId: animal.id,
          type: 'STATUS_CHANGE',
          fromStatus: 'AVAILABLE',
          toStatus: 'IN_TREATMENT',
          date: data.entryDate,
          userId: user.id,
        },
      });
    }

    // ADOPTION movement for adopted animals
    if (data.status === 'ADOPTED') {
      await prisma.movement.create({
        data: {
          animalId: animal.id,
          type: 'ADOPTION',
          fromStatus: 'AVAILABLE',
          toStatus: 'ADOPTED',
          date: (data as any).adoptionDate,
          userId: user.id,
        },
      });
    }
  }

  console.log(`✅ Seed concluído: ${demoAnimals.length} animais criados com movimentações.`);
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
