export type EstadoFeedback = "rascunho" | "agendado" | "realizado" | "cancelado"
export type ModalidadeFeedback = "teams" | "presencial"
export type TecnicoFeedback = { id: string; nome: string; ativo: boolean }
export type AcaoFeedback = { id: string; descricao: string; responsavel: string; prazo: string; status: "aberta" | "em_andamento" | "concluida" }
export type EscolaFeedback = { id: string; nome: string; cie: string | null; vinculo: "id" | "nome" }
export type RegistroFeedback = {
  id: string; chamado: string; escola: string; tecnico: string; categoria: string; subcategoria: string
  status: string; data_referencia: string; data_abertura: string | null; data_prevista: string | null
  data_visita: string | null; data_finalizacao: string | null; registros_field: number
  tem_descricao: boolean; tem_resolucao: boolean
  central: null | { situacao: string; finalizados: number; rascunhos: number; automatica: boolean }
}
export type SnapshotFeedback = {
  versao: 1; gerado_em: string; assinatura: string; tecnico: TecnicoFeedback
  periodo: { inicio: string; fim: string }; carteira: EscolaFeedback[]; registros: RegistroFeedback[]
  sem_data: number; marco_relatorios: string
  calendario: { versao: string; dias_semana: number[]; anos_configurados: number[]; dias_sem_expediente: string[] }
}
export type TotaisFeedback = { total: number; realizados: number; pendentes: number; escolas: number }
export type ResumoFeedback = {
  id: string; tecnico_id: string | null; tecnico_nome: string; competencia: string
  tipo: "mensal" | "acompanhamento"; status: EstadoFeedback; modalidade: ModalidadeFeedback
  inicio: string | null; duracao_min: number; versao: number; totais: TotaisFeedback
  periodo_inicio: string; periodo_fim: string; atualizado_nome: string; updated_at: string
  acoes: AcaoFeedback[]; indicadores_em: string
}
export type Feedback = ResumoFeedback & {
  local: string; link_reuniao: string; participantes: string; pauta: string; relato: string; escuta: string
  motivo_cancelamento: string; snapshot: SnapshotFeedback; atividade_id: string | null
  criado_por: string | null; criado_nome: string; atualizado_por: string | null
  created_at: string; realizado_em: string | null
}
export type FiltrosFeedback = { ano: number; mes: number; tecnico: string; status: "todos" | EstadoFeedback; pagina: number }
export type PainelFeedback = {
  contexto: { id: string; nome: string; role: "admin" | "seintec" }; gerado_em: string
  ano: number; mes: number; pagina: number; tamanho: number; total: number
  tecnicos: TecnicoFeedback[]; registros: ResumoFeedback[]
  resumo: { agendados: number; realizados: number; rascunhos: number; cancelados: number; tecnicos: number
    acoes: number; acoes_concluidas: number; acoes_vencidas: number }
  evolucao: Array<{ mes: number; realizados: number; agendados: number }>
}
export type HistoricoFeedback = { id: string; usuario_nome: string; usuario_role: string; acao: string
  alteracoes: Record<string, unknown>; registrado_em: string }
export type DadosFeedback = {
  id: string; operacao: string; versao: number; tecnico_id: string; competencia: string
  tipo: "mensal" | "acompanhamento"; status: EstadoFeedback; modalidade: ModalidadeFeedback
  inicio_local: string; duracao_min: number; local: string; link_reuniao: string; participantes: string
  periodo_inicio: string; periodo_fim: string; pauta: string; relato: string; escuta: string
  acoes: AcaoFeedback[]; motivo_cancelamento: string; atualizar_indicadores: boolean
}
export const LABEL_STATUS: Record<EstadoFeedback, string> = {
  rascunho: "Rascunho", agendado: "Agendado", realizado: "Realizado", cancelado: "Cancelado",
}
export const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]
