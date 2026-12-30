// Validates content/ and copies it to public/content/ for the static build.
// With --check it only validates.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadCourse, toManifest } from './content.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(here, '../public/content')

let units
try {
  units = loadCourse()
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
const lessons = units.flatMap((unit) => unit.lessons)

if (!process.argv.includes('--check')) {
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(path.join(outDir, 'lessons'), { recursive: true })
  writeFileSync(path.join(outDir, 'course.json'), JSON.stringify(toManifest(units)))
  for (const lesson of lessons) {
    writeFileSync(path.join(outDir, 'lessons', `${lesson.slug}.json`), JSON.stringify(lesson))
  }
}
console.log(`Content OK: ${units.length} units, ${lessons.length} lessons`)
