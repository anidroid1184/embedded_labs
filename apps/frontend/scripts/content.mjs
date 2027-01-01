import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import Ajv from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'

const here = path.dirname(fileURLToPath(import.meta.url))
export const CONTENT_DIR = path.resolve(here, '../../../content')

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))

/** Steps with a right answer. The others are only read or watched. */
const GRADED_KINDS = new Set([
  'quiz', 'challenge', 'match', 'order', 'asm', 'code', 'debug', 'board',
])

/** Rules a JSON Schema cannot express. */
function checkSteps(lesson, report) {
  const seen = new Set()
  for (const step of lesson.steps) {
    const fail = (message) => report(`step "${step.id}": ${message}`)
    if (seen.has(step.id)) fail('repeated step id')
    seen.add(step.id)

    if (step.quiz && step.quiz.answer >= step.quiz.choices.length) {
      fail('quiz.answer points past the last choice')
    }
    if (step.table?.rows.some((row) => row.length !== step.table.columns.length)) {
      fail('a table row does not match the number of columns')
    }
    if (step.challenge && step.challenge.start === step.challenge.target) {
      fail('challenge starts already solved')
    }
    const repeated = (texts) => new Set(texts.map((text) => JSON.stringify(text))).size < texts.length
    if (step.match && ['left', 'right'].some((side) => repeated(step.match.pairs.map((pair) => pair[side])))) {
      fail('two pairs share a text, so there is more than one answer')
    }
    if (step.order && repeated(step.order.lines)) fail('two lines are the same')
    if (step.kind.endsWith('_run') && (step.asm ?? step.program).goal) fail('it has a goal, so it is not a _run step')
    if (step.debug && step.debug.line > step.debug.source.split('\n').length) fail('debug.line is past the end')
    if (step.debug && repeated(step.debug.fixes)) fail('two fixes are the same')
    if (step.kind === 'mask' && (step.visual?.mask === undefined || step.visual.value === undefined)) {
      fail('mask steps need visual.value and visual.mask')
    }
    for (const part of [step.challenge, step.register, step.visual]) {
      if (!part) continue
      const limit = 2 ** part.bitWidth
      const values = [part.start, part.target, part.value, part.mask, part.a, part.b]
      if (values.some((value) => value !== undefined && value >= limit)) {
        fail(`a value does not fit in ${part.bitWidth} bits`)
      }
    }
    for (const field of step.register?.fields ?? []) {
      if (field.high < field.low || field.high >= step.register.bitWidth) {
        fail(`field "${field.name}" is out of range`)
      }
    }
  }
  if (lesson.kind === 'test' && lesson.steps.some((step) => !GRADED_KINDS.has(step.kind))) {
    report('a test can only contain steps with an answer')
  }
}

/** Reads every unit in order. Throws one error listing all the problems found. */
export function loadCourse(contentDir = CONTENT_DIR) {
  const ajv = new Ajv({ allErrors: true })
  addFormats(ajv)
  const schemaDir = path.join(contentDir, 'schema')
  const validators = {
    unit: ajv.compile(readJson(path.join(schemaDir, 'unit.schema.json'))),
    lesson: ajv.compile(readJson(path.join(schemaDir, 'lesson.schema.json'))),
  }

  const problems = []
  const owners = new Map()
  const unitsDir = path.join(contentDir, 'units')

  function load(kind, file) {
    const name = path.relative(contentDir, file)
    const report = (message) => problems.push(`${name}: ${message}`)
    const { $schema: _schema, ...data } = readJson(file)
    if (!validators[kind](data)) {
      for (const error of validators[kind].errors) {
        report(`${error.instancePath || '/'} ${error.message}`)
      }
      return null
    }
    for (const key of [`${kind} slug ${data.slug}`, data.id && `id ${data.id}`].filter(Boolean)) {
      if (owners.has(key)) report(`${key} is already used in ${owners.get(key)}`)
      owners.set(key, name)
    }
    if (kind === 'lesson') checkSteps(data, report)
    return data
  }

  const units = readdirSync(unitsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((folder) => {
      const dir = path.join(unitsDir, folder)
      const unit = load('unit', path.join(dir, 'unit.json'))
      const lessons = readdirSync(dir)
        .filter((name) => name.endsWith('.json') && name !== 'unit.json')
        .sort()
        .map((name) => load('lesson', path.join(dir, name)))
        .filter(Boolean)
      return { ...unit, lessons }
    })

  if (problems.length > 0) {
    throw new Error(`Invalid content:\n  - ${problems.join('\n  - ')}`)
  }
  return units
}

/** The words of the course. Each one points to the lesson that teaches it. */
export function loadGlossary(units, contentDir = CONTENT_DIR) {
  const ajv = new Ajv({ allErrors: true })
  const validate = ajv.compile(readJson(path.join(contentDir, 'schema', 'glossary.schema.json')))
  const data = readJson(path.join(contentDir, 'glossary.json'))
  const problems = validate(data)
    ? []
    : validate.errors.map((error) => `${error.instancePath || '/'} ${error.message}`)
  const slugs = new Set(units.flatMap((unit) => unit.lessons.map((lesson) => lesson.slug)))
  const seen = new Set()
  for (const { id, lesson } of data.terms) {
    if (seen.has(id)) problems.push(`repeated term "${id}"`)
    seen.add(id)
    if (!slugs.has(lesson)) problems.push(`"${id}" points to "${lesson}", which is not a lesson`)
  }
  if (problems.length > 0) throw new Error(`Invalid glossary:\n  - ${problems.join('\n  - ')}`)
  return data.terms
}

/** What the learning path needs, without the full steps. */
export function toManifest(units) {
  return units.map(({ lessons, ...unit }) => ({
    ...unit,
    lessons: lessons
      .filter((lesson) => lesson.status === 'published')
      .map(({ steps, ...lesson }) => ({
        ...lesson,
        stepIds: steps.map((step) => step.id),
        gradedIds: steps.filter((step) => GRADED_KINDS.has(step.kind)).map((step) => step.id),
      })),
  }))
}
