import "server-only"
import { createServerSupabase } from "@/lib/supabase-server"
import { canAccess } from "@/lib/canAccess"
import { PERMISSAO_FEEDBACK } from "./modelo"
export class ErroFeedback extends Error { constructor(message: string, public status = 400) { super(message) } }
export async function acessoFeedback(signal: AbortSignal) {
  const supabase = await createServerSupabase({ fetch: (input, init) => fetch(input, { ...init, signal }) })
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new ErroFeedback("Entre novamente para acessar os feedbacks.", error && ![401, 403].includes(error.status || 0) ? 503 : 401)
  const perfil = await supabase.from("usuarios").select("id,nome,role").eq("id", user.id).abortSignal(signal).maybeSingle()
  if (perfil.error) throw new ErroFeedback("Não foi possível conferir o perfil. Tente novamente.", 503)
  if (!perfil.data || !["admin", "seintec"].includes(perfil.data.role) || !canAccess(perfil.data.role, PERMISSAO_FEEDBACK)) throw new ErroFeedback("Somente admin e SEINTEC podem acessar os feedbacks.", 403)
  return { supabase, usuario: { id: user.id, nome: String(perfil.data.nome || "Usuário autenticado"), role: String(perfil.data.role) } }
}
export type ClienteFeedback = Awaited<ReturnType<typeof acessoFeedback>>["supabase"]
export async function rpcFeedback<T>(supabase: ClienteFeedback, nome: string, args: Record<string, unknown>, signal: AbortSignal): Promise<T> {
  const { data, error } = await supabase.rpc(nome, args).abortSignal(signal)
  if (error) {
    const codigo = error.code || ""
    if (codigo === "42501") throw new ErroFeedback("Seu perfil não possui acesso aos feedbacks.", 403)
    if (["42883", "PGRST202", "42P01"].includes(codigo)) throw new ErroFeedback("A atualização do banco dos feedbacks ainda precisa ser aplicada pela administração.", 503)
    if (codigo === "40001") throw new ErroFeedback(error.message, 409)
    if (codigo === "23505") throw new ErroFeedback("Já existe um feedback mensal deste técnico nesta competência. Abra o registro existente ou use a opção Acompanhamento adicional.", 409)
    if (codigo === "P0002") throw new ErroFeedback("Feedback não encontrado.", 404)
    if (codigo === "57014") throw new ErroFeedback("A operação demorou mais que o esperado. Seu preenchimento foi mantido; confira o registro e tente novamente.", 503)
    if (["54000", "22023", "P0001"].includes(codigo)) throw new ErroFeedback(error.message, codigo === "54000" ? 422 : 400)
    if (codigo.startsWith("22") || codigo.startsWith("23")) throw new ErroFeedback("Confira os campos, datas e limites do preenchimento.", 400)
    console.error("[Feedbacks/consulta]", codigo)
    throw new ErroFeedback("Não foi possível concluir a consulta dos feedbacks. Tente novamente.", 503)
  }
  if (data === null) throw new ErroFeedback("A consulta não retornou os dados esperados.", 503)
  return data as T
}
export function parametrosPainel(f: { ano: number; mes: number; tecnico: string; status: string; pagina: number }, exportar = false) {
  return { p_ano: f.ano, p_mes: f.mes, p_tecnico: f.tecnico || null, p_status: f.status, p_pagina: exportar ? 1 : f.pagina, p_tamanho: 20, p_exportar: exportar }
}
export const privadoFeedback = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" }
