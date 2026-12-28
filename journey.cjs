const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
async function test() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(8000);
    p.on("pageerror", console.error);
    await p.goto("http://127.0.0.1:3000");
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    const fill = (field, value) =>
      p
        .locator("[name=" + field + "]")
        .first()
        .fill(value);
    await fill("name", "test_" + Date.now());
    const password = require("node:crypto").randomUUID();
    await fill("password", password);
    await click("Create account");
    await p.getByText("Add link", { exact: true }).click();
    await fill("title", "Example resource");
    await fill("url", "https://example.com");
    await click("Add to feed");
    await p.fill("[type=search]", "Example resource");
    await p.locator("main > article").first().waitFor();
    await click("Follow");
    await p.getByText("Unfollow", { exact: true }).waitFor();
    await click("Following");
    await click("Unfollow");
    await p.locator("main > article").waitFor({ state: "detached" });
    await click("For you");
    await p.getByText("Edit details").click();
    await p.locator("main > article [name=collection]").first().fill("Reading");
    await fill("notes", "Benchmark CUDA batches");
    await fill("deadline", "2020-01-01T12:00+05:30");
    await click("Update");
    await p
      .getByText(/Expired/)
      .first()
      .waitFor();
    await p.getByText("Unsave", { exact: true }).waitFor();
    await click("Saved");
    await p.locator("[aria-label=Collection]").selectOption("Reading");
    await click("Hide");
    await p.locator("main > article").waitFor({ state: "detached" });
    await click("Hidden");
    await click("Restore");
    await p.locator("main > article").waitFor({ state: "detached" });
    await click("Saved");
    await p.locator("main > article").waitFor();
    assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.getByText("Research desk", { exact: true }).click();
    await fill("question", "CUDA");
    await click("Find evidence");
    await p
      .locator("article p")
      .filter({ hasText: "Benchmark CUDA batches" })
      .waitFor();
    await p.getByText("Study groups & account").click();
    await p.getByText("Delete account", { exact: true }).click();
    await fill("password", password);
    p.once("dialog", (dialog) => dialog.accept());
    await click("Delete permanently");
    await p.getByRole("button", { name: "Sign in" }).waitFor();
    console.log("Browser journey passed");
  } finally {
    await browser.close();
  }
}
test();
