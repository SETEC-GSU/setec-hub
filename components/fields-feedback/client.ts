"use client"
export class FalhaFeedback extends Error { constructor(message: string, public status: number) { super(message) } }
export async function consultarFeedback<T>(parametros: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const r = await fetch(`/api/fields/feedbacks?${new URLSearchParams(parametros)}`, { signal, cache: "no-store" })
  const data = await r.json().catch(() => null)
  if (!r.ok) throw new FalhaFeedback(data?.erro || "Não foi possível consultar os feedbacks.", r.status)
  if (!data) throw new Error("A consulta não retornou os dados esperados.")
  return data as T
}
export async function baixarFeedback(pedido: Record<string, unknown>, signal?: AbortSignal) {
  const r = await fetch("/api/fields/feedbacks/pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pedido), signal, cache: "no-store" })
  if (!r.ok) { const data = await r.json().catch(() => null); throw new FalhaFeedback(data?.erro || "Não foi possível gerar o PDF.", r.status) }
  if (!r.headers.get("content-type")?.includes("application/pdf")) throw new Error("A resposta não é um PDF válido.")
  const blob = await r.blob()
  if (signal?.aborted) return
  const url = URL.createObjectURL(blob), a = document.createElement("a")
  a.href = url; a.download = r.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] || "SETEC_Feedback_Fields.pdf"
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000)
}
