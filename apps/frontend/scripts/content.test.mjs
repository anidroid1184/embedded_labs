// @vitest-environment node
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { CONTENT_DIR, loadCourse, toManifest } from './content.mjs'

describe('course content', () => {
  let dir

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'content-'))
    cpSync(CONTENT_DIR, dir, { recursive: true })
  })
  afterEach(() => rmSync(dir, { recursive: true }))

  function edit(file, change) {
    const target = path.join(dir, 'units/01-bits-and-numbers', file)
    const data = JSON.parse(readFileSync(target, 'utf8'))
    change(data)
    writeFileSync(target, JSON.stringify(data))
  }

  it('is valid, and ends every unit with a test', () => {
    for (const unit of loadCourse()) expect(unit.lessons.at(-1).kind).toBe('test')
  })

  it('leaves drafts out of the path', () => {
    edit('01-bits-and-bytes.json', (lesson) => (lesson.status = 'draft'))
    const slugs = toManifest(loadCourse(dir))[0].lessons.map((lesson) => lesson.slug)
    expect(slugs).not.toContain('bits-and-bytes')
  })

  it('reports every problem at once', () => {
    edit('01-bits-and-bytes.json', (lesson) => delete lesson.title.en)
    edit('02-number-bases.json', (lesson) => {
      lesson.steps.at(-1).quiz.answer = 9
      lesson.steps[1].id = lesson.steps[0].id
    })
    edit('03-base-conversion.json', (lesson) => (lesson.slug = 'signed-numbers'))
    expect(() => loadCourse(dir)).toThrow(
      /01-bits-and-bytes.json: \/title.*'en'[^]*repeated step id[^]*past the last choice[^]*already used/,
    )
  })
})
