import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [, , shardArg, totalArg, verifyArg] = process.argv
const shard = Number(shardArg)
const total = Number(totalArg)
if (!Number.isInteger(shard) || !Number.isInteger(total) || shard < 1 || shard > total) {
  throw new Error('Expected a shard number between 1 and the total shard count')
}
const cli = join(process.cwd(), 'node_modules', '@playwright', 'test', 'cli.js')
const collect = (...args) => {
  const raw = execFileSync(process.execPath, [cli, 'test', '--list', '--reporter=json', ...args], {
    encoding: 'utf8', maxBuffer: 20 * 1024 * 1024,
  })
  const report = JSON.parse(raw)
  if (report.errors?.length) throw new Error(`Playwright collection failed: ${JSON.stringify(report.errors)}`)
  const tests = []
  function walk(suite, titles = []) {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        const description = `[${test.projectName}] › ${spec.file} › ${[...titles, spec.title].join(' › ')}`
        tests.push({ id: `${test.projectName}:${spec.id}`, description, file: spec.file, title: spec.title })
      }
    }
    for (const child of suite.suites ?? []) walk(child, [...titles, child.title])
  }
  for (const suite of report.suites ?? []) walk(suite)
  if (!tests.length || new Set(tests.map(test => test.id)).size !== tests.length) {
    throw new Error('Playwright collection is empty or contains duplicate tests')
  }
  return tests
}

// These few cases dominated the previous run. Unknown cases receive the
// same default estimate and join the least loaded group automatically.
function weight(test) {
  const { file, title } = test
  if (file === 'painted-world-atlas.spec.ts' && title.includes('originals open the matching WebGL room')) {
    return title.startsWith('2024') ? 144 : title.startsWith('2025') ? 84 : 90
  }
  if (file === 'painted-world-hanging.spec.ts') {
    if (title.startsWith('each painting is framed')) return 135
    if (title.includes('shows the scene and reaches')) return 105
    if (title.startsWith('year controls focus')) return 32
  }
  if (file === 'painted-world-walk.spec.ts' || file === 'painted-world-services.spec.ts') return 30
  if (file === 'orchard-motion.spec.ts') return 45
  if (file === 'painted-worlds.spec.ts') {
    if (title.startsWith('the homepage dialog opens')) return 55
    if (title.startsWith('the embedded orchard scene fills')) return 30
  }
  return 10
}

const original = collect()
const groups = Array.from({ length: total }, () => ({ weight: 0, tests: [] }))
for (const test of original.sort((a, b) => weight(b) - weight(a) || a.id.localeCompare(b.id))) {
  const group = groups.reduce((best, current) => current.weight < best.weight ? current : best)
  group.tests.push(test)
  group.weight += weight(test)
}
if (groups.some(group => !group.tests.length)) throw new Error('Some browser test groups are empty')

const directory = mkdtempSync(join(tmpdir(), 'painted-world-tests-'))
try {
  const selected = verifyArg === '--verify' ? groups : [groups[shard - 1]]
  for (const [index, group] of selected.entries()) {
    const path = join(directory, `group-${index + 1}.txt`)
    writeFileSync(path, group.tests.map(test => test.description).join('\n') + '\n')
    const listed = collect('--test-list', path)
    const expected = group.tests.map(test => test.id).sort()
    if (JSON.stringify(listed.map(test => test.id).sort()) !== JSON.stringify(expected)) {
      throw new Error(`Group ${index + 1} does not select exactly its assigned tests`)
    }
    console.log(`Browser group ${verifyArg === '--verify' ? index + 1 : shard}/${total}: ${expected.length} tests, estimated ${group.weight}s`)
    if (verifyArg !== '--verify') {
      // The six shards already run in parallel. Give each software-rendered
      // WebGL scene the runner's CPU instead of compiling three halls at once.
      const run = spawnSync(process.execPath, [cli, 'test', '--test-list', path, '--workers=1'], { stdio: 'inherit' })
      if (run.error) throw run.error
      process.exitCode = run.status ?? 1
    }
  }
  if (verifyArg === '--verify') {
    const all = groups.flatMap(group => group.tests.map(test => test.id)).sort()
    if (JSON.stringify(all) !== JSON.stringify(original.map(test => test.id).sort())) {
      throw new Error('The six groups do not cover every collected test exactly once')
    }
    console.log(`All ${all.length} tests are covered exactly once`)
  }
} finally {
  rmSync(directory, { recursive: true, force: true })
}
