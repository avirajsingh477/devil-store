import { prisma } from '../src/db.js';

async function main() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('Database connected!');
  } catch (error) {
    console.error('Database connection failed:', error);
  }
  await prisma.$disconnect();
}

main().catch(console.error);
