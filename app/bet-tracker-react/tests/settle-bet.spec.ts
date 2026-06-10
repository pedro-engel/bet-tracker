// Prerequisites: CAP backend running on http://localhost:4004 AND React dev server on http://localhost:5173
// Note: This test does NOT submit the settle form to avoid mutating test data
import { test, expect } from '@playwright/test'

test.describe('Settle Bet flow', () => {
  test('settle modal opens when SETTLE button is clicked', async ({ page }) => {
    await page.goto('/')

    // Wait for bets table to load
    await expect(page.getByTestId('bets-table')).toBeVisible({ timeout: 10000 })

    const settleBtns = page.getByTestId('settle-btn')
    const count = await settleBtns.count()

    if (count === 0) {
      test.skip()
      return
    }

    // Click the first settle button
    await settleBtns.first().click()

    // Modal must appear
    await expect(page.getByTestId('settle-modal')).toBeVisible({ timeout: 5000 })
  })

  test('settle modal contains result dropdowns and confirm button', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('bets-table')).toBeVisible({ timeout: 10000 })

    const settleBtns = page.getByTestId('settle-btn')
    const count = await settleBtns.count()

    if (count === 0) {
      test.skip()
      return
    }

    await settleBtns.first().click()
    await expect(page.getByTestId('settle-modal')).toBeVisible({ timeout: 5000 })

    // At least one select inside the modal must be present
    const modalSelects = page.getByTestId('settle-modal').locator('select')
    await expect(modalSelects.first()).toBeVisible()

    // Select WIN from the first dropdown inside the modal
    await modalSelects.first().selectOption('WIN')

    // Save button must be present and enabled (we do NOT click it to avoid mutating data)
    const saveBtn = page.getByRole('button', { name: /save results/i })
    await expect(saveBtn).toBeVisible()
    await expect(saveBtn).toBeEnabled()
  })

  test('settle modal closes when CANCEL is clicked', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('bets-table')).toBeVisible({ timeout: 10000 })

    const settleBtns = page.getByTestId('settle-btn')
    const count = await settleBtns.count()

    if (count === 0) {
      test.skip()
      return
    }

    await settleBtns.first().click()
    await expect(page.getByTestId('settle-modal')).toBeVisible({ timeout: 5000 })

    await page.getByRole('button', { name: /cancel/i }).click()
    await expect(page.getByTestId('settle-modal')).not.toBeVisible({ timeout: 3000 })
  })
})
