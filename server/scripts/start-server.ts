import { prisma } from '../src/db.js';
import { app } from '../src/app.js';
import { env } from '../src/env.js';

// Force Prisma to not use prepared statements by flushing the cache
// This is a workaround for PGlite "prepared statement s0 already exists" error
async function main() {
  try {
    // Try a simple query first to warm up the connection
    await prisma.$executeRaw`SELECT 1`;
    console.log('[api] database connected');
    
    const server = app.listen(env.port, '127.0.0.1', () => {
      console.log(`[api] Devil Store API listening on http://127.0.0.1:${env.port}`);
      console.log(`[api] storefront origin: ${env.appUrl}`);
    });
    
    server.on('error', (code: string, message: string) => {
      if (code === 'EADDRINUSE') {
        console.error(`Port ${env.port} is in use. Trying alternative...`);
        // Try alternative port
        const altServer = app.listen(0, '127.0.0.1', () => {
          const altPort = (altServer.address() as any).port;
          console.log(`[api] Listening on alternative port ${altPort}`);
        });
        altServer.on('error', (e: any) => {
          console.error('Failed to start server:', e.message);
        });
      } else {
        console.error('Server error:', code, message);
      }
    });
  } catch (error) {
    console.error('[api] database is not reachable:', error);
    process.exit(1);
  }
}

main().catch(console.error);
