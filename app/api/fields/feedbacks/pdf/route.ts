import { NextRequest, NextResponse } from "next/server"
import { acessoFeedback, ErroFeedback, parametrosPainel, privadoFeedback, rpcFeedback } from "@/lib/fields-feedback/server"
import { UUID_FEEDBACK, validarFiltrosFeedback } from "@/lib/fields-feedback/modelo"
import type { Feedback, PainelFeedback } from "@/lib/fields-feedback/types"
import { htmlFeedbackIndividual, htmlFeedbackPainel } from "@/lib/fields-feedback/html"
export const runtime = "nodejs", dynamic = "force-dynamic", maxDuration = 60
export async function POST(req: NextRequest) {
  const c = new AbortController(), cancelar = () => c.abort(); let timer = setTimeout(cancelar, 20000)
  req.signal.addEventListener("abort", cancelar, { once: true }); if (req.signal.aborted) cancelar()
  let browser: Awaited<ReturnType<typeof import("@/lib/relatorios/pdfServidor").abrirRenderizador>> | undefined
  try {
    const origem = req.headers.get("origin"); if (origem && origem !== req.nextUrl.origin) throw new ErroFeedback("Origem inválida.", 403)
    const { supabase, usuario } = await acessoFeedback(c.signal), raw = await req.text()
    if (raw.length > 12000) throw new ErroFeedback("Solicitação extensa demais.", 413)
    let pedido; try { pedido = JSON.parse(raw) } catch { throw new ErroFeedback("Solicitação inválida.") }
    let html: string, nome: string
    if (pedido?.id) {
      if (typeof pedido.id !== "string" || !UUID_FEEDBACK.test(pedido.id) || !Number.isSafeInteger(pedido.versao)) throw new ErroFeedback("Selecione uma versão válida do feedback.")
      const f = await rpcFeedback<Feedback>(supabase, "hub_feedback_detalhe", { p_id: pedido.id }, c.signal)
      if (f.versao !== pedido.versao) throw new ErroFeedback("O feedback mudou. Atualize a lista ou reabra o registro antes de gerar o PDF.", 409)
      html = htmlFeedbackIndividual(f, new Date().toISOString(), usuario.nome)
      nome = `SETEC_Feedback_${f.competencia.slice(0, 7)}_${f.id.slice(0, 8)}.pdf`
    } else {
      let filtros; try { filtros = validarFiltrosFeedback(pedido?.filtros || {}) } catch (e) { throw new ErroFeedback(e instanceof Error ? e.message : "Filtros inválidos.") }
      const painel = await rpcFeedback<PainelFeedback>(supabase, "hub_feedback_painel", parametrosPainel(filtros, true), c.signal)
      if (painel.registros.length !== painel.total) throw new ErroFeedback("A consulta ficou incompleta. Nenhum relatório parcial foi emitido.", 503)
      html = htmlFeedbackPainel(painel, filtros); nome = `SETEC_Feedbacks_${filtros.ano}${filtros.mes ? `-${String(filtros.mes).padStart(2, "0")}` : "_Anual"}.pdf`
    }
    clearTimeout(timer); timer = setTimeout(cancelar, 35000)
    const [{ abrirRenderizador }, { pdfFeedback }] = await Promise.all([import("@/lib/relatorios/pdfServidor"), import("@/lib/fields-feedback/pdf")])
    browser = await abrirRenderizador(); const bytes = await pdfFeedback(browser, html, c.signal)
    if (bytes.length > 4 * 1024 * 1024) throw new ErroFeedback("O PDF ultrapassou o limite de tamanho. No painel, selecione um recorte menor ou gere os encontros individualmente.", 422)
    return new NextResponse(new Uint8Array(bytes), { headers: { ...privadoFeedback, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${nome}"` } })
  } catch (e) {
    const status = e instanceof ErroFeedback ? e.status : c.signal.aborted ? 503 : 500
    if (status === 500) console.error("[Feedbacks/PDF]", e instanceof Error ? e.message : "Falha na exportação")
    return NextResponse.json({ erro: e instanceof ErroFeedback ? e.message : c.signal.aborted ? "A geração foi interrompida. Tente novamente ou reduza o recorte." : "Não foi possível gerar o PDF. Seus dados foram mantidos." }, { status, headers: privadoFeedback })
  } finally { clearTimeout(timer); req.signal.removeEventListener("abort", cancelar); c.abort(); await browser?.close().catch(() => undefined) }
}
