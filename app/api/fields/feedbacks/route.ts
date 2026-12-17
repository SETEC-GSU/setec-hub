import { NextRequest, NextResponse } from "next/server"
import { acessoFeedback, ErroFeedback, parametrosPainel, privadoFeedback, rpcFeedback } from "@/lib/fields-feedback/server"
import { dataCivilValida, UUID_FEEDBACK, validarDadosFeedback, validarFiltrosFeedback } from "@/lib/fields-feedback/modelo"
export const runtime = "nodejs", dynamic = "force-dynamic", maxDuration = 60
async function atender(req: NextRequest) {
  const c = new AbortController(), cancelar = () => c.abort(), timer = setTimeout(cancelar, 40000)
  req.signal.addEventListener("abort", cancelar, { once: true }); if (req.signal.aborted) cancelar()
  try {
    const origem = req.headers.get("origin")
    if (origem && origem !== req.nextUrl.origin) throw new ErroFeedback("Origem da solicitação inválida.", 403)
    const { supabase } = await acessoFeedback(c.signal)
    let resultado: unknown
    if (req.method === "POST") {
      const raw = await req.text()
      if (raw.length > 65536) throw new ErroFeedback("O preenchimento excedeu o limite de tamanho.", 413)
      let pedido: unknown; try { pedido = JSON.parse(raw) } catch { throw new ErroFeedback("Solicitação inválida.") }
      let dados; try { dados = validarDadosFeedback(pedido) } catch (e) { throw new ErroFeedback(e instanceof Error ? e.message : "Confira o preenchimento.") }
      resultado = await rpcFeedback(supabase, "hub_feedback_salvar", { p_dados: dados }, c.signal)
    } else {
      const p = req.nextUrl.searchParams, acao = p.get("acao") || "painel"
      if (acao === "painel") {
        let filtros; try { filtros = validarFiltrosFeedback(p) } catch (e) { throw new ErroFeedback(e instanceof Error ? e.message : "Confira os filtros.") }
        resultado = await rpcFeedback(supabase, "hub_feedback_painel", parametrosPainel(filtros), c.signal)
      } else if (acao === "detalhe" || acao === "historico") {
        const id = p.get("id") || ""
        if (!UUID_FEEDBACK.test(id)) throw new ErroFeedback("Selecione um feedback válido.")
        const antes = p.get("antes")
        if (antes && !/^\d{1,18}$/.test(antes)) throw new ErroFeedback("Página do histórico inválida.")
        resultado = await rpcFeedback(supabase, acao === "detalhe" ? "hub_feedback_detalhe" : "hub_feedback_historico", { p_id: id, ...(acao === "historico" ? { p_antes: antes || null } : {}) }, c.signal)
      } else if (acao === "anteriores") {
        const tecnico = p.get("tecnico") || "", ignorar = p.get("ignorar") || ""
        if (!UUID_FEEDBACK.test(tecnico) || ignorar && !UUID_FEEDBACK.test(ignorar)) throw new ErroFeedback("Selecione um técnico válido.")
        resultado = await rpcFeedback(supabase, "hub_feedback_anteriores", { p_tecnico: tecnico, p_ignorar: ignorar || null }, c.signal)
      } else if (acao === "preparar") {
        const tecnico = p.get("tecnico") || "", inicio = p.get("inicio") || "", fim = p.get("fim") || ""
        if (!UUID_FEEDBACK.test(tecnico) || !dataCivilValida(inicio) || !dataCivilValida(fim) || fim < inicio || (Date.parse(fim) - Date.parse(inicio)) / 86400000 > 365) throw new ErroFeedback("Selecione o técnico ativo e um período de até 366 dias.")
        resultado = await rpcFeedback(supabase, "hub_feedback_preparar", { p_tecnico: tecnico, p_inicio: inicio, p_fim: fim }, c.signal)
      } else throw new ErroFeedback("Ação inválida.")
    }
    return NextResponse.json(resultado, { headers: privadoFeedback })
  } catch (e) {
    const status = e instanceof ErroFeedback ? e.status : c.signal.aborted ? 503 : 500
    if (status === 500) console.error("[Feedbacks/API]", e instanceof Error ? e.message : "Erro interno")
    return NextResponse.json({ erro: e instanceof ErroFeedback ? e.message : c.signal.aborted ? "A operação foi interrompida. Seu preenchimento permanece na tela; confira o registro antes de tentar novamente." : "Não foi possível concluir a operação. Seu preenchimento foi mantido." }, { status, headers: privadoFeedback })
  } finally { clearTimeout(timer); req.signal.removeEventListener("abort", cancelar); c.abort() }
}
export const GET = atender
export const POST = atender
