import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    let seed = 1;
    Math.random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  });
  await page.goto("/");
  await expect(page.locator("calcite-list-item[calcite-hydrated]")).toHaveCount(200);
});

async function nestedSiblings(page: Page): Promise<Locator> {
  const group = await page.evaluate(() => {
    const list = [...document.querySelectorAll("calcite-list")].find(
      (element) =>
        element.getAttribute("group") !== "root" &&
        element.children.length >= 3 &&
        [...element.children].every((item) => !item.querySelector("calcite-list")),
    );
    return list?.getAttribute("group");
  });
  if (!group) {
    throw new Error("No nested list with three leaf siblings");
  }
  return page.locator(`calcite-list[group="${group}"] > calcite-list-item`);
}

async function itemLabel(item: Locator): Promise<string> {
  const label = await item.locator('[role="row"]').first().getAttribute("aria-label");
  if (!label) {
    throw new Error("List item has no accessible label");
  }
  return label;
}

function stateRow(page: Page, label: string): Locator {
  return page
    .locator(".state-panel tbody tr")
    .filter({ has: page.getByRole("cell", { name: label, exact: true }) });
}

test("nested sort menu updates current positions in the live state", async ({ page }) => {
  const siblings = await nestedSiblings(page);
  const firstLabel = await itemLabel(siblings.first());
  const secondLabel = await itemLabel(siblings.nth(1));
  const count = await siblings.count();
  const firstPath = firstLabel.slice("Item ".length);
  const parentPath = firstPath.slice(0, firstPath.lastIndexOf("."));

  const handle = siblings.first().locator("calcite-sort-handle");
  await handle.getByRole("button").first().click();
  await handle.getByRole("menuitem", { name: "Move to bottom" }).click();

  await expect(siblings.last().locator('[role="row"]').first()).toHaveAttribute(
    "aria-label",
    firstLabel,
  );
  await expect(stateRow(page, firstLabel).locator("td").nth(1)).toHaveText(
    `${parentPath}.${count}`,
  );
  await expect(stateRow(page, secondLabel).locator("td").nth(1)).toHaveText(`${parentPath}.1`);
  await expect(page.locator(".state-panel [role=status]")).toHaveText(
    `Reordered Item ${parentPath} children.`,
  );
});

test("dragging nested siblings updates the live state", async ({ page }) => {
  const siblings = await nestedSiblings(page);
  const firstLabel = await itemLabel(siblings.first());
  const secondLabel = await itemLabel(siblings.nth(1));
  const handle = siblings.first().locator("calcite-sort-handle");
  await handle.scrollIntoViewIfNeeded();
  const start = await handle.boundingBox();
  const target = await siblings.nth(1).boundingBox();
  if (!start || !target) {
    throw new Error("Drag handle or target is not visible");
  }
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2 + 12, { steps: 5 });
  await page.mouse.move(target.x + target.width / 2, target.y + target.height - 2, { steps: 20 });
  await page.mouse.up();

  await expect(siblings.first().locator('[role="row"]').first()).toHaveAttribute(
    "aria-label",
    secondLabel,
  );
  await expect(stateRow(page, firstLabel).locator("td").nth(1)).toHaveText(
    secondLabel.slice("Item ".length),
  );
  await expect(stateRow(page, secondLabel).locator("td").nth(1)).toHaveText(
    firstLabel.slice("Item ".length),
  );
});

test("selection and shift-selection update the live state", async ({ page }) => {
  const siblings = await nestedSiblings(page);
  const labels = await Promise.all([0, 1, 2].map((index) => itemLabel(siblings.nth(index))));
  await siblings.nth(0).locator(".selection-container").click();
  await siblings
    .nth(2)
    .locator(".selection-container")
    .click({ modifiers: ["Shift"] });

  for (const label of labels) {
    await expect(stateRow(page, label).locator("td").nth(3)).toHaveText("Yes");
  }
  await expect(page.locator(".state-panel tbody tr")).toHaveCount(3);

  await siblings.nth(1).locator(".selection-container").click();
  await expect(stateRow(page, labels[1]!)).toHaveCount(0);
  await expect(page.locator(".state-panel tbody tr")).toHaveCount(2);
});

test("favorite toggle adds and removes an item from the live state", async ({ page }) => {
  const siblings = await nestedSiblings(page);
  const item = siblings.first();
  const label = await itemLabel(item);
  const menu = item.locator(":scope > calcite-action-menu");
  const trigger = menu.getByRole("button", { name: `Actions for ${label}`, exact: true });

  await trigger.click();
  await menu.getByRole("menuitem", { name: `Favorite ${label}` }).click();
  await expect(stateRow(page, label).locator("td").nth(2)).toHaveText("Yes");
  await expect(stateRow(page, label).locator("td").nth(3)).toHaveText("No");

  await trigger.click();
  await menu.getByRole("menuitem", { name: `Unfavorite ${label}` }).click();
  await expect(stateRow(page, label)).toHaveCount(0);
  await expect(page.getByText("No moved, favorite, or selected items yet.")).toBeVisible();
});
