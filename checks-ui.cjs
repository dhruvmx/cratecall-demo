const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const url = process.env.SITE || "http://127.0.0.1:4545/";
async function test() {
  const b = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  try {
    for (const width of [390, 1366]) {
      const ctx = await b.newContext({ viewport: { width, height: 844 } });
      const p = await ctx.newPage();
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("dialog", (dialog) => dialog.accept());
      p.setDefaultTimeout(22000);
      const click = (name) =>
        p.getByText(name, { exact: true }).first().click();
      const fill = (name, v) => p.getByLabel(name, { exact: true }).fill(v);
      const see = (t) => p.getByText(t).first().waitFor();
      await p.goto(url);
      await see("Prepare slip");
      assert.equal(
        await p.evaluate(() => document.body.scrollWidth <= innerWidth),
        true,
      );
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await click("Prepare slip");
      await fill("Minimum reserve", "50");
      assert(await p.getByText("Save pending slip").isDisabled());
      await fill("Minimum reserve", "20");
      await click("Save pending slip");
      await click("Confirm handover");
      for (const n of [7, 11]) {
        await fill("Return quantity", String(n));
        await click("Log return");
        await see(n === 7 ? "11 outstanding" : /· Returned/i);
      }
      await ctx.setOffline(true);
      await p.reload();
      await see(/· Returned/i);
      await ctx.setOffline(false);
      await click("Use real data");
      await click("Shifts");
      await fill("Route", "Test Route");
      await fill("Due", "30");
      await fill("Ready returns", "15");
      await click("Save");
      await see("15 of 30 ready");
      await click("Storage");
      await click("Back up now");
      await see("Private snapshot saved");
      await p.reload();
      await see("Revision 1");
      await click("Restore");
      await see("Restored.");
      if (url.startsWith("https:")) {
        const second = await b.newContext();
        const other = await second.newPage();
        const recovery = await p.evaluate(() =>
          localStorage.getItem("cratecall-key-v1"),
        );
        assert.ok(recovery);
        other.on("dialog", (d) =>
          d.type() === "prompt" ? d.accept(recovery) : d.accept(),
        );
        await other.goto(url);
        const press = (t) =>
          other.getByText(t, { exact: true }).first().click();
        await press("Use real data");
        await press("Storage");
        await press("Use another key");
        await other
          .getByText("Connected. Select Restore", { exact: false })
          .waitFor();
        await press("Restore");
        await other.getByText("Restored.").waitFor();
        await press("Shifts");
        await other.getByText("15 of 30 ready").waitFor();
        await second.close();
        console.log("Cross-device restore passed");
      }
      await click("Delete backup");
      await see("Server copy deleted");
      assert.deepEqual(errors, []);
      console.log(
        width,
        "passed: reserve, loan, partial/full returns, offline reload, shift, backup, restore, delete",
      );
      await ctx.close();
    }
  } finally {
    await b.close();
  }
}
test().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
