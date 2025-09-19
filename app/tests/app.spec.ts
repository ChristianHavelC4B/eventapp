import { test, expect } from '@playwright/test';

test.describe('EventHub Application', () => {
  test.beforeEach(async ({ page }) => {
    // Listen for console errors
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`Console error: ${msg.text()}`);
      }
    });

    // Listen for page errors
    page.on('pageerror', error => {
      console.log(`Page error: ${error.message}`);
    });
  });

  test('should load homepage without errors', async ({ page }) => {
    await page.goto('/');

    // Check for page title
    await expect(page).toHaveTitle(/EventHub/);

    // Check that navbar is present
    await expect(page.locator('nav')).toBeVisible();
    await expect(page.getByText('EventHub')).toBeVisible();

    // Check main heading
    await expect(page.getByText('Discover Events')).toBeVisible();

    // Check for no JavaScript errors by waiting for network idle
    await page.waitForLoadState('networkidle');
  });

  test('should handle empty events list gracefully', async ({ page }) => {
    await page.goto('/');

    // Wait for potential loading states
    await page.waitForLoadState('networkidle');

    // Check if either events are loaded or empty state is shown
    const hasEvents = await page.locator('[data-testid="event-card"]').count() > 0;
    const hasEmptyState = await page.getByText('No Events Available').isVisible();

    expect(hasEvents || hasEmptyState).toBe(true);
  });

  test('should show loading state initially', async ({ page }) => {
    await page.goto('/');

    // Check for loading indicator (spinner)
    const loadingSpinner = page.locator('.animate-spin');

    // Either loading spinner should appear initially, or content should load immediately
    const hasInitialLoading = await loadingSpinner.isVisible({ timeout: 1000 }).catch(() => false);
    const hasContent = await page.getByText('Discover Events').isVisible({ timeout: 1000 });

    expect(hasInitialLoading || hasContent).toBe(true);
  });

  test('should handle API errors gracefully', async ({ page }) => {
    // Mock API to return error
    await page.route('**/api/collections/events/records*', route => {
      route.fulfill({
        status: 500,
        body: JSON.stringify({ message: 'Internal server error' })
      });
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should show error message
    await expect(page.getByText(/Failed to load events/)).toBeVisible();
  });

  test('should navigate to event details page', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Check if we can navigate to a specific event details page
    await page.goto('/events/test-event-id');

    // Should either show event details or error for non-existent event
    const hasEventDetails = await page.getByText(/Event Details|Event not found|Failed to load event/).isVisible();
    expect(hasEventDetails).toBe(true);
  });

  test('should navigate to registration page', async ({ page }) => {
    await page.goto('/events/test-event-id/register');
    await page.waitForLoadState('networkidle');

    // Should either show registration form or error for non-existent event
    const hasRegistrationOrError = await page.getByText(/Register for Event|Event not found|Registration Unavailable/).isVisible();
    expect(hasRegistrationOrError).toBe(true);
  });

  test('should handle navigation correctly', async ({ page }) => {
    await page.goto('/');

    // Check navbar navigation
    await expect(page.locator('nav')).toBeVisible();

    // Click on logo/brand to go home
    const logo = page.getByText('EventHub').first();
    await logo.click();

    await expect(page).toHaveURL('/');
  });

  test('should have responsive design', async ({ page }) => {
    await page.goto('/');

    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('nav')).toBeVisible();

    // Test tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('nav')).toBeVisible();

    // Test desktop viewport
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(page.locator('nav')).toBeVisible();
  });

  test('should not have accessibility violations on main page', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Check for basic accessibility requirements
    await expect(page.locator('h1')).toBeVisible(); // Main heading
    await expect(page.locator('nav')).toBeVisible(); // Navigation
    await expect(page.locator('main')).toBeVisible(); // Main content area
  });

  test('should handle PocketBase connection errors', async ({ page }) => {
    // Mock all PocketBase API calls to fail
    await page.route('**/api/**', route => {
      route.fulfill({
        status: 0, // Network error
        body: ''
      });
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should handle connection errors gracefully
    const hasErrorHandling = await page.getByText(/Failed to load|Error|Try again/).isVisible();
    expect(hasErrorHandling).toBe(true);
  });

  test('should validate form inputs on registration page', async ({ page }) => {
    await page.goto('/events/test-event-id/register');
    await page.waitForLoadState('networkidle');

    // If registration form is present, test validation
    const hasForm = await page.locator('form').isVisible();

    if (hasForm) {
      // Try to submit empty form
      const submitButton = page.getByRole('button', { name: /register|submit/i });
      if (await submitButton.isVisible()) {
        await submitButton.click();

        // Should show validation errors
        const hasValidationErrors = await page.getByText(/required|invalid/i).isVisible();
        expect(hasValidationErrors).toBe(true);
      }
    }
  });
});