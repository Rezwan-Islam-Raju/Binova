// Guideline 7: test/expect come from here — no spec imports @playwright/test directly.
// The `page` fixture always gives the SAME tab of the SAME Chromium window (scripts/lib/browser.js).
const { test: base, expect } = require("@playwright/test");
const { ensurePage } = require("./browser");

const test = base.extend({
  page: async ({}, use) => {
    const { page } = await ensurePage();
    await use(page);
  },
});

test.describe.configure({ mode: "serial" });

module.exports = { test, expect };
