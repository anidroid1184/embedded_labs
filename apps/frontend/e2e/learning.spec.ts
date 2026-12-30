import { expect, test, type Page } from '@playwright/test'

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

test('the path shows all the units and suggests the first lesson', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.path-unit')).toHaveCount(6)
  await expect(page.locator('.path-node')).toHaveCount(34)
  await expect(page.getByTestId('node-bits-and-bytes')).toContainText('Next')
  await page.getByTestId('cta').click()
  await expect(page).toHaveURL(FIRST_LESSON)
})

test('finishing a lesson turns on its bit and survives a reload', async ({ page }) => {
  await finishFirstLesson(page)
  await expect(page.getByTestId('xp')).toHaveText('80 XP')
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
  await expect(page.getByTestId('xp')).toHaveText('80 XP')
  await expect(page.getByTestId('nav-profile')).toContainText('Ada')
})
