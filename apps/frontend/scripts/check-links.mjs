// Opens every external link of content/ and the docs, and says which ones are gone.
// It needs a network without restrictions, so it runs on GitHub every week.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { CONTENT_DIR, loadCourse } from './content.mjs'

const AT_ONCE = 12
const TIMEOUT_MS = 25_000
// Some servers answer these to any program, although the page is there
const REFUSALS = new Set([401, 403, 405, 406, 429, 503, 999])

const root = path.dirname(CONTENT_DIR)
const places = new Map()
const add = (url, place) => places.set(url, [...(places.get(url) ?? []), place])

for (const unit of loadCourse()) {
  for (const { url } of unit.links) add(url, unit.slug)
  for (const lesson of unit.lessons) {
    for (const step of lesson.steps) for (const { url } of step.sources ?? []) add(url, `${lesson.slug}/${step.id}`)
  }
}
const docs = ['README.md', ...readdirSync(path.join(root, 'docs')).map((name) => `docs/${name}`)]
for (const name of docs.filter((item) => item.endsWith('.md'))) {
  for (const [, url] of readFileSync(path.join(root, name), 'utf8').matchAll(/\]\((https?:[^\s)]+)\)/g)) add(url, name)
}

async function open(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; link-check)', Accept: 'text/html,*/*' },
  })
  const isPage = response.headers.get('content-type')?.includes('html')
  const title = isPage ? /<title[^>]*>([^<]*)/i.exec(await response.text())?.[1].trim().replace(/\s+/g, ' ') : undefined
  if (!isPage) await response.body?.cancel()
  return { status: response.status, title: title ?? response.headers.get('content-type') ?? '' }
}

async function check(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const { status, title } = await open(url)
      if (status < 400) return { state: 'ok', detail: title }
      if (REFUSALS.has(status)) return { state: 'unsure', detail: `HTTP ${status}` }
      if (attempt === 2) return { state: 'broken', detail: `HTTP ${status}` }
    } catch (error) {
      const code = error.cause?.code ?? error.name
      // A name that does not exist is a broken link. A slow server may come back
      if (attempt === 2) return { state: code === 'ENOTFOUND' ? 'broken' : 'unsure', detail: code }
    }
  }
}

const queue = [...places.keys()].sort()
const results = []
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let url = queue.shift(); url; url = queue.shift()) results.push({ url, ...(await check(url)) })
  }),
)

const order = ['ok', 'unsure', 'broken']
results.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || a.url.localeCompare(b.url))
for (const { url, state, detail } of results) {
  console.log(`${state.padEnd(6)} ${url}  ${detail}${state === 'ok' ? '' : `  (${places.get(url).join(', ')})`}`)
}
const count = (state) => results.filter((item) => item.state === state).length
console.log(`\n${count('ok')} open, ${count('unsure')} to check by hand, ${count('broken')} broken`)
if (count('broken') > 0) process.exit(1)
