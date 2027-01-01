import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'

const UNITS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../content/units')

/** The path is checked against the content, so a new lesson does not break the tests. */
const units = readdirSync(UNITS)
const lessonCount = units.flatMap((unit) => readdirSync(path.join(UNITS, unit))).length - units.length

function readLesson(file: string) {
  return JSON.parse(readFileSync(path.join(UNITS, file), 'utf8'))
}

const FIRST_LESSON = '/lessons/bits-and-bytes'

async function finishFirstLesson(page: Page) {
  await page.goto(FIRST_LESSON)
  const next = page.getByTestId('btn-next')
  for (let step = 0; step < 3; step += 1) await next.click()

  // Challenge: the register must hold 5
  await expect(next).toBeDisabled()
  await page.getByTestId('bit-2').click()
  await page.getByTestId('btn-check').click()
  await expect(page.getByText('Almost: only one bit is different.')).toBeVisible()
  await page.getByTestId('bit-0').click()
  await expect(page.getByTestId('challenge-value')).toHaveText('0x05 = 5')
  await page.getByTestId('btn-check').click()
  await next.click()
  await next.click()

  // Quiz: wrong first, then right
  await page.getByTestId('choice-1').click()
  await expect(page.getByText('Not that one. Try another.')).toBeVisible()
  await expect(next).toBeDisabled()
  await page.getByTestId('choice-2').click()
  await next.click()
  await expect(page.getByTestId('lesson-done')).toBeVisible()
}

const xp = async (page: Page) => Number.parseInt((await page.getByTestId('xp').textContent()) ?? '')

test('the path shows all the units and suggests the first lesson', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.path-unit')).toHaveCount(units.length)
  await expect(page.locator('.path-node')).toHaveCount(lessonCount)
  await expect(page.getByTestId('node-bits-and-bytes')).toContainText('Next')
  await page.getByTestId('cta').click()
  await expect(page).toHaveURL(FIRST_LESSON)
})

test('finishing a lesson turns on its bit and survives a reload', async ({ page }) => {
  await finishFirstLesson(page)
  // 6 steps and the lesson. Today's missions can add more
  await expect.poll(() => xp(page)).toBeGreaterThanOrEqual(80)
  await page.getByTestId('next-lesson').click()
  await expect(page).toHaveURL('/lessons/number-bases')

  await page.goto('/')
  await expect(page.getByTestId('node-bits-and-bytes')).toContainText('Completed')
  await expect(page.getByTestId('node-number-bases')).toContainText('Next')
})

test('a lesson resumes at the first pending step', async ({ page }) => {
  await page.goto(FIRST_LESSON)
  await page.getByTestId('btn-next').click()
  await expect(page.getByTestId('step-position')).toHaveText('Step 2 of 6')
  await page.reload()
  await expect(page.getByTestId('step-position')).toHaveText('Step 2 of 6')
})

test('the bit animation can be stepped, played and reset', async ({ page }) => {
  await page.goto('/lessons/bitwise-basics')
  const frame = page.getByTestId('frame-indicator')
  await expect(frame).toHaveText('Frame 1/2')
  await page.getByTestId('btn-step').click()
  await expect(frame).toHaveText('Frame 2/2')
  await page.getByTestId('btn-reset').click()
  await expect(frame).toHaveText('Frame 1/2')
  await page.getByTestId('btn-play').click()
  await expect(frame).toHaveText('Frame 2/2')
})

test('language changes everything and is remembered', async ({ page }) => {
  await page.goto('/lessons/bitwise-basics')
  await page.getByTestId('lang-es').click()
  await expect(page.getByRole('heading', { name: 'Fundamentos bitwise' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Fundamentos bitwise' })).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ve cómo se mueven los bits')
})

test('profile is saved, backed up, deleted and restored', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await finishFirstLesson(page)
  const earned = await xp(page)
  await page.getByTestId('nav-profile').click()
  await page.getByTestId('profile-name').fill('Ada')
  await page.getByRole('radio', { name: 'Cyan' }).check()
  await page.getByTestId('profile-save').click()
  await expect(page.getByTestId('nav-profile')).toContainText('Ada')
  await page.reload()
  await expect(page.getByTestId('profile-name')).toHaveValue('Ada')

  await page.getByRole('button', { name: 'Copy backup' }).click()
  const backup = await page.evaluate(() => navigator.clipboard.readText())
  await page.getByRole('button', { name: 'Delete my data' }).click()
  await page.getByRole('button', { name: 'Yes, delete' }).click()
  await expect(page.getByTestId('xp')).toHaveText('0 XP')

  await page.getByTestId('backup-input').fill('nonsense')
  await page.getByTestId('btn-restore').click()
  await expect(page.getByText('That is not an Embedded Labs backup.')).toBeVisible()
  await page.getByTestId('backup-input').fill(backup)
  await page.getByTestId('btn-restore').click()
  await expect(page.getByTestId('xp')).toHaveText(`${earned} XP`)
  await expect(page.getByTestId('nav-profile')).toContainText('Ada')
})

/** Answers a step through the interface, as a student would. */
async function solve(page: Page, step: ReturnType<typeof readLesson>) {
  if (step.kind === 'match') {
    for (const pair of step.match.pairs.keys()) {
      await page.getByTestId(`left-${pair}`).click()
      await page.getByTestId(`right-${pair}`).click()
    }
  }
  if (step.kind === 'order') {
    for (const line of step.order.lines.keys()) await page.getByTestId(`line-${line}`).click()
  }
  if (step.kind === 'quiz') await page.getByTestId(`choice-${step.quiz.answer}`).click()
  if (step.kind === 'challenge') {
    const { start, target, bitWidth } = step.challenge
    for (let bit = 0; bit < bitWidth; bit += 1) {
      if (((start ^ target) >> bit) & 1) await page.getByTestId(`bit-${bit}`).click()
    }
    await page.getByTestId('btn-check').click()
  }
  if (step.kind === 'asm') {
    await page.getByTestId('code-editor').fill(step.asm.solution)
    await page.getByTestId('asm-run').click()
  }
  if (step.kind === 'code') {
    await page.getByTestId('code-editor').fill(step.program.solution)
    await page.getByTestId('code-check').click()
  }
  if (step.kind === 'board') await page.getByTestId(`part-${step.board.part}`).click()
  if (step.kind === 'debug') {
    await page.getByTestId(`code-line-${step.debug.line}`).click()
    await page.getByTestId('accuse').click()
    const fixes = page.getByTestId('fix')
    for (let index = 0; await fixes.count(); index += 1) await fixes.nth(index).click()
    await expect(page.getByText('Fixed!')).toBeVisible()
  }
}

test('a unit boss loses health with every right answer', async ({ page }) => {
  const lesson = readLesson('15-firmware-structure/05-test-firmware-structure.json')
  await page.goto(`/lessons/${lesson.slug}`)
  const boss = page.getByTestId('boss')
  await expect(boss).toContainText('Spaghetti Knot')
  await expect(boss).toContainText('5/5')
  // A wrong pair costs the first try, not the step
  await page.getByTestId('left-0').click()
  await page.getByTestId('right-1').click()
  await expect(page.getByText('Those two do not go together.')).toBeVisible()

  for (const [index, step] of lesson.steps.entries()) {
    if (step.kind === 'order') {
      await page.getByTestId('line-1').click()
      await expect(page.getByText('That is not number 1.')).toBeVisible()
    }
    await solve(page, step)
    await expect(boss).toContainText(`${4 - index}/5`)
    await page.getByTestId('btn-next').click()
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You debugged Spaghetti Knot')
  await expect(page.getByRole('img', { name: 'Signal: 2 of 3' })).toBeVisible()
  await expect(page.getByTestId('toast').first()).toBeVisible()
})

for (const file of [
  '06-arduino/05-test-arduino.json',
  '09-assembly-basics/05-test-assembly-basics.json',
]) {
  test(`the simulators grade the answers in ${file}`, async ({ page }) => {
    const lesson = readLesson(file)
    await page.goto(`/lessons/${lesson.slug}`)
    for (const step of lesson.steps) {
      await expect(page.getByTestId('btn-next')).toBeDisabled()
      await solve(page, step)
      await page.getByTestId('btn-next').click()
    }
    await expect(page.getByTestId('lesson-done')).toBeVisible()
  })
}

test('the lab stops a program on a line and points at mistakes', async ({ page }) => {
  await page.goto('/lab')
  await page.getByTestId('code-step').click()
  await page.getByTestId('code-line-9').click()
  await page.getByTestId('toggle-stop').click()
  await page.getByTestId('code-run').click()
  await expect(page.locator('.code-view .is-current')).toContainText('delay(500);')
  await expect(page.getByTestId('serial')).toHaveText('on')

  await page.getByTestId('code-reset').click()
  await page.getByTestId('code-editor').fill('void setup() {\n  missing = 1;\n}\nvoid loop() {}')
  await page.getByTestId('code-run').click()
  await expect(page.getByTestId('code-error')).toContainText('Line 2.')

  await page.getByTestId('tab-asm').click()
  await page.getByTestId('asm-run').click()
  await expect(page.getByTestId('registers')).toContainText('0x00000037')
})

test('an arcade round is scored and its record is kept', async ({ page }) => {
  await finishFirstLesson(page)
  await page.clock.install()
  await page.getByRole('link', { name: 'Arcade' }).click()
  await page.getByTestId('play-bits').click()
  for (let solved = 0; solved < 3; solved += 1) {
    const target = Number(await page.getByTestId('arcade-prompt').textContent())
    for (let bit = 0; bit < 8; bit += 1) {
      if ((target >> bit) & 1) await page.getByTestId(`bit-${bit}`).click()
    }
    await expect(page.getByTestId('arcade-score')).toHaveText(`${solved + 1} points`)
  }
  await page.clock.fastForward(61_000)
  await expect(page.getByTestId('arcade-result')).toContainText('New record!')
  await page.reload()
  await expect(page.getByText('Your record: 3')).toBeVisible()
})

test('an experiment answers to the student', async ({ page }) => {
  await page.goto('/lab?tab=experiments')
  const experiment = page.getByTestId('explore').first()
  await expect(experiment).toBeVisible()
  const before = await experiment.innerHTML()
  await experiment.locator('button, input').first().press('ArrowRight')
  await experiment.locator('button, input').first().press('Enter')
  await expect.poll(() => experiment.innerHTML()).not.toBe(before)
})

test('a solved exercise comes back to be reviewed', async ({ page }) => {
  await page.goto('/review')
  await expect(page.getByTestId('review-start')).toHaveCount(0)
  await finishFirstLesson(page)
  await page.goto('/review')
  // Nothing is due on the same day, but it can be practiced. The challenge took more tries, so it goes first
  await page.getByTestId('review-start').click()
  await expect(page.getByTestId('review-position')).toHaveText('Exercise 1 of 2')
  await expect(page.getByTestId('review-next')).toBeDisabled()
  await page.getByTestId('bit-2').click()
  await page.getByTestId('bit-0').click()
  await page.getByTestId('btn-check').click()
  await page.getByTestId('review-next').click()
  await page.getByTestId('choice-2').click()
  await page.getByTestId('review-next').click()
  await expect(page.getByTestId('review-done')).toBeVisible()
  await expect(page.getByText('2 of 2 right the first time.')).toBeVisible()
})

test('the glossary finds a word and leads to its lesson', async ({ page }) => {
  await page.goto('/glossary')
  await page.getByTestId('glossary-search').fill('watchdog')
  await page.getByRole('link', { name: 'Open the lesson: Watchdog' }).click()
  await expect(page).toHaveURL('/lessons/timeouts-and-watchdog')
})
