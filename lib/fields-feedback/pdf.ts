import "server-only"
import { readFile } from "node:fs/promises"
import path from "node:path"
import type { Browser } from "puppeteer-core"
import { cabecalhoInstitucionalHtml } from "@/lib/brand/relatorios"
import { logoSetecDataUri } from "@/lib/brand/identidade"
export async function pdfFeedback(browser: Browser, html: string, signal: AbortSignal) {
  if (signal.aborted) throw new Error("Exportação interrompida.")
  const [brasao, logo] = await Promise.all([readFile(path.join(process.cwd(), "public/brand/brasao-sp-relatorios.jpg")), readFile(path.join(process.cwd(), "public/brand/setec-hub-logo-horizontal-light.png"))])
  const header = cabecalhoInstitucionalHtml(`data:image/jpeg;base64,${brasao.toString("base64")}`).replace(logoSetecDataUri("claro"), `data:image/png;base64,${logo.toString("base64")}`)
  const page = await browser.newPage(), cancelar = () => { void page.close().catch(() => undefined) }
  signal.addEventListener("abort", cancelar, { once: true })
  try {
    await page.setJavaScriptEnabled(false); await page.setRequestInterception(true)
    page.on("request", r => { void (r.url().startsWith("data:") || r.url().startsWith("about:") ? r.continue() : r.abort()).catch(() => undefined) })
    await page.emulateMediaType("print"); await page.setContent(html, { waitUntil: "load", timeout: 20000 })
    return Buffer.from(await page.pdf({ format: "A4", printBackground: true, displayHeaderFooter: true, timeout: 30000, margin: { top: "35mm", bottom: "18mm", left: "15mm", right: "15mm" }, headerTemplate: header, footerTemplate: '<div style="width:100%;padding:0 15mm;display:flex;justify-content:space-between;font:8px Arial;color:#64748b"><span>SETEC Hub · Feedbacks Fields</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>' }))
  } finally { signal.removeEventListener("abort", cancelar); await page.close().catch(() => undefined) }
}
