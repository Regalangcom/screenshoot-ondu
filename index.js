const { chromium } = require("playwright");
const fs = require("fs");

(async () => {
  const browser = await chromium.launch({
    channel: "msedge",
    headless: false,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
  });

  const page = await context.newPage();
  const urls = ["https://uk.onduline.com/en/diy"];

  for (const url of urls) {
    try {
      console.log("🚀 Processing:", url);

      await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });

      // 🔥 delay random (anti bot)
      await page.waitForTimeout(1500 + Math.random() * 1500);

      await page.addStyleTag({
        content: `
        header,
        .navbar,
        .menu,
        .sticky,
        .fixed,
        .page__header {
          display: none !important;
        }
      `,
      });

      // 🔥 ambil slug
      const slug = new URL(page.url()).pathname
        .split("/")
        .filter(Boolean)
        .pop()
        .replace(/[^a-z0-9\-]/gi, "");

      const dir = `screenshots/${slug}`;
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // 🔥 tunggu block utama (optional)
      await page
        .waitForSelector("#block-onduline-theme-contenudelapageprincipale", {
          timeout: 10000,
        })
        .catch(() => console.log("⚠️ Block utama tidak ditemukan"));

      // 🔥 scroll (lazy load fix)
      await autoScroll(page);

      // 🔥 ambil section
      const items = page.locator(
        "#block-onduline-theme-contenudelapageprincipale, .page__footer.bg-dark.onduline_footer",
      );

      const count = await items.count();
      console.log(`📦 Total section (${slug}):`, count);

      if (count === 0) {
        console.log("⚠️ Tidak ada section ditemukan");
        continue;
      }

      for (let i = 0; i < count; i++) {
        try {
          const el = items.nth(i);

          await el.scrollIntoViewIfNeeded();
          await page.waitForTimeout(500);

          const className = await el.getAttribute("class");
          const safeName = className
            ? className.split(" ")[0].replace(/[^a-z0-9\-]/gi, "")
            : "section";

          await el.screenshot({
            path: `${dir}/${slug}-${safeName}-${i}.png`,
          });

          console.log(`✅ Saved: ${slug}-${safeName}-${i}.png`);
        } catch (err) {
          console.log("❌ Error screenshot section:", err.message);
        }
      }

      // 🔥 delay antar halaman
      await page.waitForTimeout(2000 + Math.random() * 2000);
    } catch (err) {
      console.log("❌ Error page:", url, err.message);
    }
  }
  await browser.close();
})();

// 🔥 auto scroll
async function autoScroll(page) {
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let totalHeight = 0;
      const distance = 500;

      const timer = setInterval(() => {
        const scrollHeight = document.body.scrollHeight;

        window.scrollBy(0, distance);
        totalHeight += distance;

        if (totalHeight >= scrollHeight) {
          clearInterval(timer);
          resolve();
        }
      }, 300);
    });
  });
}
