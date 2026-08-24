import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Criar usuário admin
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@betprime.com' },
    update: {},
    create: {
      email: 'admin@betprime.com',
      name: 'Administrador',
      password: adminPassword,
      role: 'ADMIN',
    },
  });
  console.log(`✅ Admin: ${admin.email}`);

  // Criar casas de apostas populares
  const bookmakers = [
    { name: 'Bet365', slug: 'bet365' },
    { name: 'Betano', slug: 'betano' },
    { name: 'Sportingbet', slug: 'sportingbet' },
    { name: 'Betfair', slug: 'betfair' },
    { name: 'Pinnacle', slug: 'pinnacle' },
    { name: '1xBet', slug: '1xbet' },
    { name: 'KTO', slug: 'kto' },
    { name: 'Novibet', slug: 'novibet' },
    { name: 'Superbet', slug: 'superbet' },
    { name: 'EstrelaBet', slug: 'estrelabet' },
  ];

  for (const bk of bookmakers) {
    await prisma.bookmaker.upsert({
      where: { slug: bk.slug },
      update: {},
      create: bk,
    });
  }
  console.log(`✅ ${bookmakers.length} casas de apostas criadas`);

  // Criar equipes do Brasileirão
  const teams = [
    'Grêmio', 'Internacional', 'São Paulo', 'Palmeiras', 'Flamengo',
    'Corinthians', 'Santos', 'Botafogo', 'Fluminense', 'Vasco',
    'Atlético-MG', 'Cruzeiro', 'Athletico-PR', 'Bahia', 'Fortaleza',
    'Juventude', 'Vitória', 'Ceará', 'Sport', 'Goiás',
  ];

  for (const name of teams) {
    await prisma.team.upsert({
      where: { name },
      update: {},
      create: {
        name,
        shortName: name.slice(0, 3).toUpperCase(),
        country: 'Brasil',
        league: 'Brasileirão Série A',
      },
    });
  }
  console.log(`✅ ${teams.length} equipes criadas`);

  console.log('🎉 Seed finalizado!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
