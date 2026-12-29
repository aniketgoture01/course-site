// After `npm run build`, makes sure no secret value ended up in the browser bundle.
// Usage: node --env-file=.env.local scripts/check-secrets.mjs
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const names = [
  'SUPABASE_SECRET_KEY', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET',
  'VDOCIPHER_API_SECRET', 'EMAIL_API_KEY', 'CRON_SECRET',
]
const secrets = names.map((n) => [n, process.env[n]]).filter(([, v]) => v && v.length >= 8)
if (secrets.length === 0) {
  console.error('No secret values loaded. Run with: node --env-file=.env.local scripts/check-secrets.mjs')
  process.exit(2)
}

const root = '.next/static'
if (!existsSync(root)) {
  console.error('.next/static not found. Run `npm run build` first.')
  process.exit(2)
}

const files = []
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f)
    statSync(p).isDirectory() ? walk(p) : files.push(p)
  }
}
walk(root)

let leaked = false
for (const file of files) {
  const text = readFileSync(file, 'utf8')
  for (const [name, value] of secrets) {
    if (text.includes(value)) { console.error(`LEAK: ${name} found in ${file}`); leaked = true }
  }
  if (text.includes('supabase.co')) console.error(`WARN: supabase.co referenced in ${file}`)
}
console.log(leaked ? 'FAILED' : `OK: checked ${files.length} files for ${secrets.length} secrets, none found.`)
process.exit(leaked ? 1 : 0)
