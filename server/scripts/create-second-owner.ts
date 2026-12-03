import { prisma } from '../src/db.js';
import { hashPassword } from '../src/lib/crypto.js';

const email = 'avirajsingh477@gmail.com';
const password = 'TempPass477!Aviraj1';

async function main() {
  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    
    if (existing) {
      console.log('User already exists:', {
        id: existing.id,
        email: existing.email,
        role: existing.role,
        name: existing.name,
      });
      
      if (existing.role !== 'SECOND_OWNER') {
        await prisma.user.update({
          where: { email },
          data: { 
            role: 'SECOND_OWNER',
            adminScope: 'BOTH',
          },
        });
        console.log('Updated role to SECOND_OWNER');
      } else {
        console.log('Already SECOND_OWNER');
      }
    } else {
      const hashed = await hashPassword(password);
      
      const user = await prisma.user.create({
        data: {
          email,
          name: 'Aviraj Singh',
          passwordHash: hashed,
          role: 'SECOND_OWNER',
          adminScope: 'BOTH',
          emailVerifiedAt: new Date(),
        },
      });
      console.log('Created new SECOND_OWNER user:', {
        id: user.id,
        email: user.email,
        role: user.role,
        adminScope: user.adminScope,
      });
      console.log('Temporary password:', password);
    }
    
    // Verify MAIN_OWNER unchanged
    const mainOwner = await prisma.user.findUnique({ where: { email: 'dhruv.chaudhary578@gmail.com' } });
    console.log('\nMAIN_OWNER unchanged:', {
      id: mainOwner?.id,
      email: mainOwner?.email,
      role: mainOwner?.role,
      name: mainOwner?.name,
    });
    
    // List all users
    const allUsers = await prisma.user.findMany({
      select: { id: true, email: true, role: true, adminScope: true, name: true },
      orderBy: { email: 'asc' },
    });
    console.log('\nAll users:');
    for (const u of allUsers) {
      console.log(' -', u.email, '|', u.role, '|', u.adminScope, '|', u.name);
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();