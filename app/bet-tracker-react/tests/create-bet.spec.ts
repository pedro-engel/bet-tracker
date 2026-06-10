// Prerequisites: CAP backend running on http://localhost:4004 AND React dev server on http://localhost:5173
import { test, expect } from '@playwright/test'

test.describe('Create Bet page', () => {
  test('displays the form fields', async ({ page }) => {
    await page.goto('/create')

    // Step 1 fields must be visible
    await expect(page.getByLabel(/type/i).first()).toBeVisible({ timeout: 10000 })
    await expect(page.getByLabel(/direction/i).first()).toBeVisible()
    await expect(page.getByLabel(/stake/i)).toBeVisible()
  })

  test('shows a selection card for SINGLE type', async ({ page }) => {
    await page.goto('/create')

    // Wait for page to load
    await expect(page.getByLabel(/type/i).first()).toBeVisible({ timeout: 10000 })

    // One selection card should be visible for SINGLE
    await expect(page.getByText('SELECTION')).toBeVisible()
    await expect(page.getByLabel(/pick/i)).toBeVisible()
    await expect(page.getByLabel(/odds/i)).toBeVisible()
  })

  test('shows ADD SELECTION button for MULTIPLE type', async ({ page }) => {
    await page.goto('/create')
    await expect(page.getByLabel(/type/i).first()).toBeVisible({ timeout: 10000 })

    // Switch to MULTIPLE
    await page.getByLabel(/type/i).first().selectOption('MULTIPLE')

    // ADD SELECTION button must appear
    await expect(page.getByRole('button', { name: /add selection/i })).toBeVisible()
  })

  test('submit button is present and shows CREATE BET text', async ({ page }) => {
    await page.goto('/create')
    await expect(page.getByLabel(/type/i).first()).toBeVisible({ timeout: 10000 })

    await expect(page.getByRole('button', { name: /create bet/i })).toBeVisible()
  })
})
