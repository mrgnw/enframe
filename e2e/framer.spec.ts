// The framer with a generated image: drop it, mark a focal point by hand, undo, then drop the image again.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';

const IMAGE = join(process.env.ENFRAME_E2E_WORK ?? '', 'landscape.png');

async function dropImage(page: Page) {
	await page.waitForLoadState('networkidle');
	const bytes = readFileSync(IMAGE).toString('base64');
	await page.evaluate(async (data) => {
		const response = await fetch(`data:image/png;base64,${data}`);
		const transfer = new DataTransfer();
		transfer.items.add(new File([await response.blob()], 'landscape.png', { type: 'image/png' }));
		window.dispatchEvent(
			new DragEvent('drop', {
				dataTransfer: transfer,
				cancelable: true,
				bubbles: true
			})
		);
	}, bytes);
}

test('a manual focal point can be added, undone and the image reopened', async ({ page }) => {
	await page.goto('/');
	await dropImage(page);

	const canvas = page.locator('.canvas-area');
	await expect(canvas).toBeVisible();
	const undo = page.getByTitle('Undo (⌘Z)');
	await expect(undo).toBeDisabled();

	await page.getByTitle('Add Focal Point (P)').click();
	await expect(undo).toBeEnabled();

	await undo.click();
	await expect(undo).toBeDisabled();

	await page.goto('/');
	await dropImage(page);
	await expect(canvas).toBeVisible();
});
