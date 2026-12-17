import { dataCivilValida, dataFeedback, normalizarFeedback, numeroFeedback } from "./modelo"
import type { EscolaFeedback, RegistroFeedback, SnapshotFeedback } from "./types"
const realizado = (r: RegistroFeedback) => ["realizado", "realizada"].includes(normalizarFeedback(r.status))
const cancelado = (r: RegistroFeedback) => ["cancelado", "cancelada"].includes(normalizarFeedback(r.status))
export function estadoRelatorioFeedback(r: RegistroFeedback, marco = "2026-09-09") {
  if (!r.chamado || !r.central) return "sem_vinculo"
  if (r.data_referencia < marco) return "anterior_marco"
  if (!realizado(r)) return "aguardando_atendimento"
  if (r.central.automatica) return "dispensa_automatica"
  if (r.central.situacao === "entregue") return "entregue"
  if (r.central.situacao === "dispensado") return "dispensa_manual"
  return "pendente"
}
export function diasUteisFeedback(a: string | null, b: string | null, calendario: SnapshotFeedback["calendario"]) {
  if (!dataCivilValida(a) || !dataCivilValida(b) || b < a || (Date.parse(b) - Date.parse(a)) / 86400000 > 3660) return null
  const excluidos = new Set(calendario.dias_sem_expediente), semana = new Set(calendario.dias_semana)
  let total = 0
  // Datas sem horário: mede o intervalo após a abertura; mesmo dia = zero.
  for (let d = Date.parse(a) + 86400000, fim = Date.parse(b); d <= fim; d += 86400000) {
    const data = new Date(d), dia = data.toISOString().slice(0, 10)
    if (semana.has(data.getUTCDay()) && !excluidos.has(dia)) total++
  }
  return total
}
export function analisarFeedback(s: SnapshotFeedback) {
  const feitos = s.registros.filter(realizado), estados = new Map(s.registros.map(r => [r.id, estadoRelatorioFeedback(r, s.marco_relatorios)]))
  const pendentes = s.registros.filter(r => estados.get(r.id) === "pendente")
  const categorias = new Map<string, { nome: string; total: number; realizados: number }>()
  for (const r of s.registros) { const nome = r.categoria.trim() || "Não categorizado", chave = normalizarFeedback(nome), g = categorias.get(chave) || { nome, total: 0, realizados: 0 }; g.total++; if (realizado(r)) g.realizados++; categorias.set(chave, g) }
  const mapas = new Map<string, Set<string>>()
  for (const e of s.carteira) for (const k of [e.id, e.nome, e.cie].filter(Boolean)) { const chave = normalizarFeedback(k); const ids = mapas.get(chave) || new Set<string>(); ids.add(e.id); mapas.set(chave, ids) }
  const porEscola = new Map<string, { escola: EscolaFeedback; realizados: number; chamados: number; pendentes: number }>()
  s.carteira.forEach(e => porEscola.set(e.id, { escola: e, realizados: 0, chamados: 0, pendentes: 0 }))
  let foraCarteira = 0, internos = 0, semRetorno = 0, datasInconsistentes = 0
  const tempos: number[] = []
  for (const r of s.registros) {
    const chave = normalizarFeedback(r.escola)
    if (["ure", "ure guarulhos sul", "ure - guarulhos sul", "diretoria de ensino guarulhos sul"].includes(chave)) internos++
    else {
      const ids = mapas.get(chave), id = ids?.size === 1 ? [...ids][0] : null, escola = id ? porEscola.get(id) : null
      if (escola) { escola.chamados++; if (realizado(r)) escola.realizados++; if (estados.get(r.id) === "pendente") escola.pendentes++ } else foraCarteira++
    }
    if (realizado(r)) {
      if (!r.tem_resolucao) semRetorno++
      const tempo = diasUteisFeedback(r.data_abertura, r.data_finalizacao, s.calendario)
      if (tempo !== null && r.data_finalizacao! <= s.gerado_em.slice(0, 10)) tempos.push(tempo)
      else datasInconsistentes++
    }
  }
  const entregues = s.registros.filter(r => estados.get(r.id) === "entregue").length
  const automaticas = s.registros.filter(r => estados.get(r.id) === "dispensa_automatica").length
  const manuais = s.registros.filter(r => estados.get(r.id) === "dispensa_manual").length
  const elegiveis = entregues + automaticas + manuais + pendentes.length
  const qualidade: string[] = []
  if (s.sem_data) qualidade.push(`${s.sem_data} registro(s) do técnico sem data de referência ficaram fora do recorte.`)
  if (datasInconsistentes) qualidade.push(`${datasInconsistentes} atendimento(s) realizado(s) sem par de datas válido para o indicador de tempo.`)
  if (foraCarteira) qualidade.push(`${foraCarteira} chamado(s) em escolas fora da carteira atual ou sem identificação inequívoca. Eles continuam no total de atendimentos.`)
  if (s.registros.some(r => !r.chamado)) qualidade.push("Há registros sem número de chamado; eles não entram na cobrança de relatórios.")
  if ([Number(s.periodo.inicio.slice(0, 4)), Number(s.periodo.fim.slice(0, 4))].some(ano => !s.calendario.anos_configurados.includes(ano))) qualidade.push("O período inclui ano sem datas excepcionais de expediente configuradas. Confira o calendário antes de interpretar o indicador de tempo.")
  const carteira = [...porEscola.values()].sort((a, b) => a.escola.nome.localeCompare(b.escola.nome, "pt-BR"))
  return { total: s.registros.length, realizados: feitos.length, abertos: s.registros.filter(r => !realizado(r) && !cancelado(r)).length,
    cancelados: s.registros.filter(cancelado).length, categorias: [...categorias.values()].sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR")),
    pendentes, entregues, automaticas, manuais, elegiveis, regularidade: elegiveis ? Math.round((entregues + automaticas + manuais) / elegiveis * 100) : null,
    carteira, escolasAtendidas: carteira.filter(e => e.realizados > 0).length, escolasSemAtendimento: carteira.filter(e => e.realizados === 0),
    foraCarteira, internos, semRetorno, mediaDias: tempos.length ? tempos.reduce((a, b) => a + b, 0) / tempos.length : null,
    amostraTempo: tempos.length, qualidade, repeticoesOrigem: s.registros.reduce((s, r) => s + Math.max(0, r.registros_field - 1), 0) }
}
export type AnaliseFeedback = ReturnType<typeof analisarFeedback>
export function roteiroFeedback(s: SnapshotFeedback, a = analisarFeedback(s)) {
  const principal = a.categorias[0]
  return [
    `1. Abertura e escuta\nComo foi o período de ${dataFeedback(s.periodo.inicio)} a ${dataFeedback(s.periodo.fim)}? Quais dificuldades, recursos ou apoios precisam ser discutidos?`,
    `2. Resultados e reconhecimento\nConferir ${a.realizados} atendimento(s) realizado(s) de ${a.total} chamado(s) no recorte. Pedir ao técnico um exemplo de solução relevante e reconhecer as contribuições verificadas.`,
    `3. Carteira e programação\nA carteira atual possui ${s.carteira.length} escola(s); ${a.escolasAtendidas} tiveram atendimento realizado pelo técnico no recorte. Examinar a programação das demais conforme as demandas, sem presumir uma obrigação de visita mensal.`,
    principal ? `4. Demandas recorrentes\n${principal.nome} reúne ${principal.total} chamado(s). Há oportunidade de orientação, manutenção preventiva, capacitação ou encaminhamento que ajude essas unidades?` : "4. Demandas recorrentes\nO recorte não possui categorias registradas. Conferir o preenchimento e ouvir o técnico sobre o cenário.",
    `5. Documentação e comunicação\n${a.pendentes.length} relatório(s) pendente(s) após atendimento realizado; ${a.entregues} entregue(s), ${a.manuais} dispensa(s) SETEC e ${a.automaticas} automática(s). Conferir os chamados listados e combinar os encaminhamentos.`,
    a.semRetorno ? `6. Qualidade dos registros\nHá ${a.semRetorno} atendimento(s) realizado(s) sem retorno textual. Validar se falta registrar a solução e quais informações precisam constar.` : "6. Qualidade e alinhamento\nRevisar a clareza dos retornos, a comunicação com a escola e os procedimentos combinados, a partir de exemplos concretos.",
    `7. Plano de acompanhamento\nRevisar os combinados anteriores. Registrar as ações deste encontro com responsável e prazo, os apoios da URE e a próxima verificação.`,
  ].join("\n\n").slice(0, 8000)
}
export const rotuloTempoFeedback = (a: AnaliseFeedback) => a.mediaDias === null ? "Sem amostra válida" : `${numeroFeedback(a.mediaDias, 1)} dias úteis · ${a.amostraTempo} atendimento(s)`
