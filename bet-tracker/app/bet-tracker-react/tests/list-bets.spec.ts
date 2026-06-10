// Prerequisites: CAP backend running on http://localhost:4004 AND React dev server on http://localhost:5173
import { test, expect } from '@playwright/test'

test.describe('List Bets page', () => {
  test('loads and displays the bets table', async ({ page }) => {
    await page.goto('/')

    // The bets table container must be visible
    await expect(page.getByTestId('bets-table')).toBeVisible({ timeout: 10000 })

    // Either rows are shown or the empty state message is present
    const rowCount = await page.getByTestId('bet-row').count()
    const emptyMsg = page.getByText('NO BETS FOUND')
    if (rowCount === 0) {
      await expect(emptyMsg).toBeVisible()
    } else {
      expect(rowCount).toBeGreaterThan(0)
    }
  })

  test('shows filter controls', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('bets-table')).toBeVisible({ timeout: 10000 })

    // Filter bar result dropdown must be present
    await expect(page.getByTestId('filter-result')).toBeVisible()
  })

  test('has navigation to create a new bet', async ({ page }) => {
    await page.goto('/')
    // Nav link to /create must be present
    const createLink = page.getByRole('link', { name: /new bet/i })
    await expect(createLink).toBeVisible()
  })
})
