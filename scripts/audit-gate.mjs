#!/usr/bin/env node
/**
 * CVE gate (static-site aware).
 *
 * `npm audit --audit-level=high` red-lights on *any* high/critical advisory in the
 * whole dependency tree — including build/dev-only tooling. This project ships a
 * **static SSG artifact** (`nuxt generate` → plain HTML/CSS/JS on GitHub Pages,
 * zero Node runtime), so a CVE in esbuild's dev server, the ws HMR socket, babel's
 * source-map handling, or shell-quote never reaches production. Those would block
 * every deploy with no actionable non-breaking fix (bumping the pinned esbuild
 * cascades into worse advisories — see wiki/inspirations/non-occluding-hint log
 * 2026-06-21 / commit history).
 *
 * This gate keeps the protection that matters: it still FAILS on any high/critical
 * advisory that is NOT on the explicit allowlist below — so a newly-disclosed CVE,
 * or one that actually reaches the shipped artifact, red-lights as before. The
 * allowlist is build/dev-only tooling, reviewed periodically; drop entries once
 * upstream (Nuxt/Vite) ships patched versions.
 *
 * Run locally the same way CI does:  node scripts/audit-gate.mjs
 */
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

// Nitro's @vercel/nft only uses @mapbox/node-pre-gyp to locate binaries.
// A clean install and Pages build pass with this tar module blocked from
// loading. Remove these entries when node-pre-gyp supports patched tar 8.
const tarBuildOnly = 'tar 7 via Nitro tracing; unused in the Pages build and absent from its static output'

/** GHSA id → why it is build/dev-only and safe for a static deploy. Revisit on upgrades. */
const ALLOWLIST = {
  'GHSA-4x5r-pxfx-6jf8': '@babel/core source-map arbitrary file read — build-time transform only',
  'GHSA-858h-whjf-mvg5': '@nuxt/devtools 3.4.2 pins simple-git 3.x; patched 4.x is outside its supported range, and devtools is not shipped in static Pages',
  'GHSA-86w9-cpqp-85rv': 'node-forge via listhen in Nitro build/dev tooling; no patched npm release is available, and no Node runtime is shipped',
  'GHSA-g7r4-m6w7-qqqr': 'esbuild dev-server file read (Windows) — dev only, not in SSG output',
  'GHSA-g4wm-2vf7-vfgr': '@nuxt/devtools 3.4.2 pins simple-git 3.x; patched 4.x is outside its supported range, and devtools is not shipped in static Pages',
  'GHSA-w7jw-789q-3m8p': 'shell-quote newline escaping — build tooling only',
  'GHSA-58qx-3vcg-4xpx': 'ws uninitialized memory — HMR dev socket only',
  'GHSA-96hv-2xvq-fx4p': 'ws fragment DoS — HMR dev socket only',
  'GHSA-fx2h-pf6j-xcff': 'vite dev-server advisory — dev only, not in SSG output',
  'GHSA-mm7m-92g8-7m47': 'nuxt build/SSR advisory — no Node runtime in static deploy',
  'GHSA-v5rq-49vh-5v5c': '@nuxt/devtools 3.4.2 pins simple-git 3.x and argv-parser 1.x; patched 4.x is outside its supported range, and devtools is not shipped in static Pages',
  'GHSA-vfj7-8cjw-p6xm': 'braces 3.0.3 via Tailwind CSS 3 file scanning; no patched release is available, and this build-time tool is not shipped in static Pages',
  'GHSA-x6jw-m9v5-85vh': '@nuxt/devtools 3.4.2 pins simple-git 3.x; patched 4.x is outside its supported range, and devtools is not shipped in static Pages',
  'GHSA-25mm-r35j-6hgm': tarBuildOnly,
  'GHSA-343g-5v7x-x325': tarBuildOnly,
  'GHSA-3wwj-8j6r-q339': tarBuildOnly,
  'GHSA-4pf9-5fpx-xmr6': tarBuildOnly,
  'GHSA-5qxq-cgm8-6j7r': tarBuildOnly,
  'GHSA-6wwr-g865-f46r': tarBuildOnly,
  'GHSA-72fp-85cc-g945': tarBuildOnly,
  'GHSA-7c32-79xj-j3jp': tarBuildOnly,
  'GHSA-9239-v992-p74f': tarBuildOnly,
  'GHSA-98v3-7xjr-fg83': tarBuildOnly,
  'GHSA-9hmx-4f52-v64x': tarBuildOnly,
  'GHSA-ffhw-4r4q-5cwv': tarBuildOnly,
  'GHSA-gvrf-jx37-rjv5': tarBuildOnly,
  'GHSA-hqgx-p3r3-2cfg': tarBuildOnly,
  'GHSA-jmj2-9c5q-vw73': tarBuildOnly,
  'GHSA-mhqm-9wj8-w7r4': tarBuildOnly,
  'GHSA-mpg7-vg3p-wc3m': tarBuildOnly,
  'GHSA-qv2w-fc3h-pm27': tarBuildOnly,
  'GHSA-rgjp-p5j7-w36x': tarBuildOnly,
  'GHSA-wpwg-r92p-fjjh': tarBuildOnly,
  'GHSA-xm6h-2993-3ch9': tarBuildOnly
}

function getAudit () {
  // npm audit exits non-zero when vulnerabilities exist; capture stdout regardless.
  try {
    return execSync('npm audit --json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch (e) {
    if (e.stdout) return e.stdout.toString()
    throw e
  }
}

// Strip a leading BOM (some shells/pipes prepend U+FEFF) without embedding the char in source.
let raw = getAudit()
if (raw.charCodeAt(0) === 0xFEFF) raw = raw.slice(1)
const report = JSON.parse(raw)
const vulns = report.vulnerabilities || {}

/** Collect distinct high/critical advisories: { ghsa, pkg, severity, title }. */
const advisories = new Map()
for (const [pkg, v] of Object.entries(vulns)) {
  for (const via of v.via || []) {
    if (typeof via !== 'object' || !via.url) continue
    if (via.severity !== 'high' && via.severity !== 'critical') continue
    const m = via.url.match(/GHSA-[\w-]+/)
    if (m) advisories.set(m[0], { ghsa: m[0], pkg, severity: via.severity, title: via.title })
  }
}

const all = [...advisories.values()].sort((a, b) => a.ghsa.localeCompare(b.ghsa))
// Require a new review if any other package starts using tar, even if npm
// deduplicates it to the very same node_modules/tar installation.
const { packages } = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))
const tarParents = Object.keys(packages).filter(path => {
  const p = packages[path]
  return p.dependencies?.tar || p.optionalDependencies?.tar || p.devDependencies?.tar || p.peerDependencies?.tar
})
const onlyTracingTar = tarParents.length === 1 && tarParents[0] === 'node_modules/@mapbox/node-pre-gyp' &&
  packages['node_modules/tar']?.version === '7.5.24' && vulns.tar?.nodes?.length === 1 &&
  vulns.tar.nodes[0] === 'node_modules/tar' && vulns.tar.isDirect === false
const isAllowed = a => ALLOWLIST[a.ghsa] === tarBuildOnly
  ? a.pkg === 'tar' && onlyTracingTar
  : Object.hasOwn(ALLOWLIST, a.ghsa)
const blocking = all.filter(a => !isAllowed(a))
const allowed = all.filter(isAllowed)

if (allowed.length) {
  console.log(`CVE gate: ${allowed.length} high/critical advisory(ies) allowlisted (build/dev-only, not in static output):`)
  for (const a of allowed) console.log(`  · [${a.severity}] ${a.ghsa} ${a.pkg} — ${ALLOWLIST[a.ghsa]}`)
}

if (blocking.length) {
  console.error(`\nCVE gate FAILED: ${blocking.length} non-allowlisted high/critical advisory(ies):`)
  for (const a of blocking) console.error(`  ✗ [${a.severity}] ${a.ghsa} ${a.pkg} — ${a.title}`)
  console.error('\nFix it (npm audit fix / upgrade), or if it is genuinely build/dev-only for this static site, add it to ALLOWLIST in scripts/audit-gate.mjs with a reason.')
  process.exit(1)
}

console.log(`\nCVE gate passed: no non-allowlisted high/critical advisories (${all.length} total high/critical, all allowlisted).`)
