import { prisma } from '../src/db.js';

async function fixAdminRole() {
  // Change admin@devilstore.test from MAIN_OWNER to CO_OWNER
  const result = await prisma.user.update({
    where: { email: 'admin@devilstore.test' },
    data: { role: 'CO_OWNER', adminScope: 'BOTH' }
  });
  console.log('Updated admin@devilstore.test:', result.email, 'role:', result.role, 'adminScope:', result.adminScope);
  
  // Create MAIN_OWNER account if it doesn't exist
  const mainOwnerEmail = 'dhruv.chaudhary578@gmail.com';
  const existing = await prisma.user.findUnique({ where: { email: mainOwnerEmail } });
  if (!existing) {
    const { hashPassword } = await import('../src/lib/crypto.js');
    const mainOwner = await prisma.user.create({
      data: {
        email: mainOwnerEmail,
        name: 'Dhruv Chaudhary',
        passwordHash: await hashPassword('+iBd44fXuTaU1LokOL/kZ1f3fJ99fW7V'),
        role: 'MAIN_OWNER',
        emailVerifiedAt: new Date(),
      }
    });
    console.log('Created MAIN_OWNER:', mainOwner.email, 'role:', mainOwner.role);
  } else {
    console.log('MAIN_OWNER already exists:', existing.email, 'role:', existing.role);
  }
}

fixAdminRole().then(() => {
  prisma.$disconnect();
}).catch(e => { 
  console.error(e); 
  prisma.$disconnect(); 
  process.exit(1); 
});
