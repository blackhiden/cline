import fs from "node:fs"
import { chromium } from "playwright"

const file = "/home/denny/Project/cline/apps/vscode/assets/notification/sounds/anime-ahh.webm"
const base64 = fs.readFileSync(file).toString("base64")
const dataUrl = `data:audio/webm;base64,${base64}`

const html = `<!DOCTYPE html><html><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src 'self' data:; script-src 'unsafe-inline'">
</head><body><script>
window.__result = new Promise((resolve) => {
  const audio = new Audio(${JSON.stringify(dataUrl)});
  audio.addEventListener("canplaythrough", () => resolve("OK"));
  audio.addEventListener("error", () => resolve("FAIL: " + (audio.error?.message ?? "unknown") + " code=" + audio.error?.code));
  audio.load();
  setTimeout(() => resolve("timeout"), 3000);
});
</script></body></html>`

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] })
const page = await browser.newPage()
const logs = []
page.on("console", (m) => logs.push(m.text()))
await page.setContent(html)
const result = await page.evaluate(() => window.__result)
console.log("CSP test:", result)
console.log("console:", logs.join(" | "))
await browser.close()
