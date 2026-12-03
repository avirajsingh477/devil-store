/**
 * Runs the Prisma CLI with the repository environment loaded, regardless of the
 * current working directory. Keeps `DATABASE_URL` in one place (.env).
 */
import { config } from 'dotenv'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(here, '..')
config({ path: path.resolve(serverRoot, '.env') })
config({ path: path.resolve(serverRoot, '..', '.env') })

const cli = path.join(serverRoot, 'node_modules', 'prisma', 'build', 'index.js')
const userArgs = process.argv.slice(2)
const schemaPath = path.join(serverRoot, 'prisma', 'schema.prisma')
// `migrate diff` takes its own schema flag; adding --schema alongside the
// datamodel flag makes Prisma reject the invocation.
const needsSchemaFlag = !userArgs.some(
  (arg) => arg.startsWith('--to-schema-datamodel') || arg.startsWith('--from-schema-datamodel'),
)

const child = spawn(
  process.execPath,
  [cli, ...userArgs, ...(needsSchemaFlag ? ['--schema', schemaPath] : [])],
  { cwd: serverRoot, env: process.env, stdio: 'inherit' },
)

child.on('error', (error) => {
  console.error('[prisma] failed to start:', error)
  process.exit(1)
})
child.on('exit', (code, signal) => {
  process.exit(code ?? (signal ? 1 : 0))
})
