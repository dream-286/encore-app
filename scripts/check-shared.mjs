// Checks that the code shared between the web app and the phone app hasn't
// drifted. Usage: node scripts/check-shared.mjs <path to the other repo>
// The list of shared files is in shared-code.json.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const here = new URL('..', import.meta.url).pathname
const other = process.argv[2]
if (!other || !existsSync(other)) {
  console.error('Usage: node scripts/check-shared.mjs <path to the other repo>')
  process.exit(2)
}
const manifest = JSON.parse(readFileSync(join(here, 'shared-code.json'), 'utf8'))

const toRegex = (glob) =>
  new RegExp(
    `^${glob
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*\*\//g, '\u0001')
      .replace(/\*\*/g, '\u0002')
      .replace(/\*/g, '[^/]*')
      .replace(/\u0001/g, '(?:.*/)?')
      .replace(/\u0002/g, '.*')}$`,
  )
const shared = manifest.shared.map(toRegex)
const skip = new Set([...manifest.notShared, ...Object.keys(manifest.pending ?? {})])

function files(root) {
  const out = []
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      if (f === 'node_modules' || f.startsWith('.')) continue
      const p = join(dir, f)
      if (statSync(p).isDirectory()) walk(p)
      else out.push(relative(root, p))
    }
  }
  for (const top of ['src', 'supabase']) if (existsSync(join(root, top))) walk(join(root, top))
  return out.filter((f) => shared.some((r) => r.test(f)) && !skip.has(f))
}

const all = [...new Set([...files(here), ...files(other)])].sort()
const problems = []
for (const f of all) {
  const a = join(here, f)
  const b = join(other, f)
  if (!existsSync(a)) problems.push(`only in ${other}: ${f}`)
  else if (!existsSync(b)) problems.push(`only here: ${f}`)
  else if (!readFileSync(a).equals(readFileSync(b))) problems.push(`different: ${f}`)
}
if (problems.length) {
  console.error(`Shared code has drifted (${problems.length}):\n  ${problems.join('\n  ')}\nCopy the newer version to the other repo, or list the file in shared-code.json.`)
  process.exit(1)
}
console.log(`${all.length} shared files match.`)
