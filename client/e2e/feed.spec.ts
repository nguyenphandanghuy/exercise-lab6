import { expect, test } from '@playwright/test';

test.describe('UIT Lab 6 Social Evidence Feed E2E', () => {
  test('validates form, merges/deduplicates delta posts and toggles WCAG aria-pressed', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { level: 1, name: /JusticeForHimassTanVuu/i })
    ).toBeVisible();

    const cards = page.locator('.post-card');
    await expect(cards).toHaveCount(2);

    await page.getByRole('button', { name: 'Gửi minh chứng' }).click();
    await expect(page.getByRole('alert')).toContainText('Nội dung bài viết tối thiểu 3 ký tự');

    await page.getByRole('button', { name: 'Giả lập delta mới' }).click();
    await expect(cards).toHaveCount(3);

    await page.getByRole('button', { name: 'Giả lập trùng _id (dedupe)' }).click();
    await expect(cards).toHaveCount(3);
    await expect(cards.first()).toContainText('[delta synced]');

    const likeBtn = cards.first().getByRole('button', { name: /(Thích|Bỏ thích) bài/i });
    await expect(likeBtn).toHaveAttribute('aria-pressed', 'false');
    await likeBtn.click();
    await expect(likeBtn).toHaveAttribute('aria-pressed', 'true');
  });
});