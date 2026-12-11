// গাইডলাইন ৭: test/expect এখান থেকে আসে — কোনো spec-এ @playwright/test সরাসরি নয়।
// `page` ফিক্সচার সবসময় SAME Chromium জানালার SAME tab দেয় (scripts/lib/browser.js)।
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
