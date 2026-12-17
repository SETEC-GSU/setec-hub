import type { AcaoFeedback, DadosFeedback, Feedback, FiltrosFeedback } from "./types"
export const ROTA_FEEDBACK = "/fields/feedbacks"
export const PERMISSAO_FEEDBACK = "fields.feedbacks.view" as const
export const UUID_FEEDBACK = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const normalizarFeedback = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " ")
export const numeroFeedback = (n: number | null | undefined, casas = 0) => n == null ? "—" : n.toLocaleString("pt-BR", { maximumFractionDigits: casas })
export function hojeFeedback(data = new Date()) { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(data) }
export function dataFeedback(v: string | null | undefined, hora = false) {
  if (!v) return "Não informado"
  if (!hora && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v.split("-").reverse().join("/")
  const d = new Date(v)
  return Number.isFinite(d.getTime()) ? d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", ...(hora ? { timeStyle: "short" } : {}) }) : "Não informado"
}
export function localFeedback(v: string | null) {
  if (!v) return ""
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(v)).map(x => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}
export function periodoCompetencia(competencia: string) {
  const inicio = `${competencia}-01`, fim = new Date(Date.UTC(Number(competencia.slice(0, 4)), Number(competencia.slice(5, 7)), 0)).toISOString().slice(0, 10)
  const hoje = hojeFeedback()
  return { inicio, fim: hoje >= inicio && hoje < fim ? hoje : fim }
}
export function dataCivilValida(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(v + "T12:00:00Z")
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v && v >= "2000-01-01" && v <= "2100-12-31"
}
export function validarFiltrosFeedback(v: URLSearchParams | Record<string, unknown>): FiltrosFeedback {
  const get = (k: string) => v instanceof URLSearchParams ? v.get(k) : v[k]
  const ano = Number(get("ano") ?? hojeFeedback().slice(0, 4)), mes = Number(get("mes") ?? 0), pagina = Number(get("pagina") ?? 1)
  const tecnico = String(get("tecnico") ?? ""), status = String(get("status") ?? "todos")
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100 || !Number.isInteger(mes) || mes < 0 || mes > 12 || !Number.isInteger(pagina) || pagina < 1 || pagina > 100000 || (tecnico && !UUID_FEEDBACK.test(tecnico)) || !["todos", "rascunho", "agendado", "realizado", "cancelado"].includes(status)) throw new Error("Confira os filtros do painel.")
  return { ano, mes, pagina, tecnico, status: status as FiltrosFeedback["status"] }
}
export function validarDadosFeedback(v: unknown): DadosFeedback {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("Preenchimento inválido.")
  const p = v as Record<string, unknown>
  const campos = ["id", "operacao", "versao", "tecnico_id", "competencia", "tipo", "status", "modalidade", "inicio_local", "duracao_min", "local", "link_reuniao", "participantes", "periodo_inicio", "periodo_fim", "pauta", "relato", "escuta", "acoes", "motivo_cancelamento", "atualizar_indicadores"]
  if (Object.keys(p).some(k => !campos.includes(k))) throw new Error("Há campos não permitidos no preenchimento.")
  const texto = (k: string, max: number) => { if (typeof p[k] !== "string" || p[k].length > max) throw new Error(`Confira o campo ${k.replaceAll("_", " ")} e seu limite de ${max} caracteres.`); return p[k].trim() }
  const id = texto("id", 36), operacao = texto("operacao", 36), tecnico_id = texto("tecnico_id", 36)
  if (!UUID_FEEDBACK.test(id) || !UUID_FEEDBACK.test(operacao) || (tecnico_id && !UUID_FEEDBACK.test(tecnico_id))) throw new Error("Selecione um técnico e identificadores válidos.")
  const competencia = texto("competencia", 7)
  if (!dataCivilValida(competencia + "-01")) throw new Error("Selecione a competência do feedback.")
  const tipo = texto("tipo", 20), status = texto("status", 20), modalidade = texto("modalidade", 20)
  if (!["mensal", "acompanhamento"].includes(tipo) || !["rascunho", "agendado", "realizado", "cancelado"].includes(status) || !["teams", "presencial"].includes(modalidade)) throw new Error("Confira o tipo, a situação e a modalidade do encontro.")
  if (!Number.isSafeInteger(p.versao) || Number(p.versao) < 0 || !Number.isInteger(p.duracao_min) || Number(p.duracao_min) < 15 || Number(p.duracao_min) > 240 || typeof p.atualizar_indicadores !== "boolean") throw new Error("Confira a duração e a versão do encontro.")
  const inicio_local = texto("inicio_local", 16)
  if (inicio_local && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(inicio_local) || !dataCivilValida(inicio_local.slice(0, 10)) || Number(inicio_local.slice(11, 13)) > 23 || Number(inicio_local.slice(14)) > 59)) throw new Error("Confira a data e o horário do encontro.")
  if (status !== "rascunho" && !inicio_local) throw new Error("Informe a data e o horário do encontro.")
  const periodo_inicio = texto("periodo_inicio", 10), periodo_fim = texto("periodo_fim", 10)
  if (!dataCivilValida(periodo_inicio) || !dataCivilValida(periodo_fim) || periodo_fim < periodo_inicio || (Date.parse(periodo_fim) - Date.parse(periodo_inicio)) / 86400000 > 365) throw new Error("O período analisado deve ter entre 1 e 366 dias.")
  const local = texto("local", 250), link_reuniao = texto("link_reuniao", 2000), participantes = texto("participantes", 1500), pauta = texto("pauta", 8000), relato = texto("relato", 12000), escuta = texto("escuta", 6000), motivo_cancelamento = texto("motivo_cancelamento", 1000)
  if (link_reuniao) { let u: URL; try { u = new URL(link_reuniao) } catch { throw new Error("Confira o link da reunião.") } if (u.protocol !== "https:" || u.username || u.password) throw new Error("Use um link HTTPS válido, sem credenciais.") }
  if (status === "realizado" && relato.length < 20) throw new Error("Registre o que foi abordado na conversa com pelo menos 20 caracteres.")
  if (status === "cancelado" && motivo_cancelamento.length < 5) throw new Error("Informe o motivo do cancelamento.")
  if (!Array.isArray(p.acoes) || p.acoes.length > 20) throw new Error("Inclua até 20 ações no plano de acompanhamento.")
  const ids = new Set<string>()
  const acoes: AcaoFeedback[] = p.acoes.map(raw => {
    if (!raw || typeof raw !== "object") throw new Error("Revise as ações do encontro.")
    const a = raw as AcaoFeedback
    if (!UUID_FEEDBACK.test(a.id) || ids.has(a.id) || typeof a.descricao !== "string" || a.descricao.trim().length < 5 || a.descricao.length > 500 || typeof a.responsavel !== "string" || !a.responsavel.trim() || a.responsavel.length > 120 || !dataCivilValida(a.prazo) || !["aberta", "em_andamento", "concluida"].includes(a.status)) throw new Error("Cada ação precisa de descrição, responsável, prazo e situação válidos.")
    ids.add(a.id); return { id: a.id, descricao: a.descricao.trim(), responsavel: a.responsavel.trim(), prazo: a.prazo, status: a.status }
  })
  return { id, operacao, tecnico_id, competencia, tipo: tipo as DadosFeedback["tipo"], status: status as DadosFeedback["status"], modalidade: modalidade as DadosFeedback["modalidade"], versao: Number(p.versao), duracao_min: Number(p.duracao_min), inicio_local, periodo_inicio, periodo_fim, local, link_reuniao, participantes, pauta, relato, escuta, motivo_cancelamento, acoes, atualizar_indicadores: p.atualizar_indicadores }
}
export function editarFeedback(f: Feedback): DadosFeedback {
  return { id: f.id, operacao: crypto.randomUUID(), versao: f.versao, tecnico_id: f.tecnico_id || "", competencia: f.competencia.slice(0, 7), tipo: f.tipo, status: f.status, modalidade: f.modalidade, inicio_local: localFeedback(f.inicio), duracao_min: f.duracao_min, local: f.local, link_reuniao: f.link_reuniao, participantes: f.participantes, periodo_inicio: f.periodo_inicio, periodo_fim: f.periodo_fim, pauta: f.pauta, relato: f.relato, escuta: f.escuta, acoes: f.acoes, motivo_cancelamento: f.motivo_cancelamento, atualizar_indicadores: false }
}
