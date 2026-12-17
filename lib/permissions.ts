import type { Role } from "./roles"

export type Permission =
  | "assistente.view"
  | "dashboard.view"
  | "usuarios.view"
  | "usuarios.create"
  | "chamados.view"
  | "chamados.ure.create"
  | "chamados.escola.create"
  | "gestaoChamados.view"
  | "relatorios.view"
  | "escolas.view"
  | "calendar.view"
  | "fields.view"
  | "fields.recomendacoes.view"
  | "fields.feedbacks.view"
  | "escolas.manage"
  | "dashboard.escolar"
  | "agenda.field"
  | "intoperacional.field"
  | "inventario.view"
  | "inventario.vgeral"
  | "apoio.usuario"
  | "tutoriais.populares"
  | "painel.chamados"
  | "avisos.view"
  | "toners.view"
  | "toners.entrada"
  | "toners.saida"
  | "toners.historico"
  | "edu.monitor"
  | "segundo.link"
  | "avaliacoes.field"
  | "gestao.equipamentos"
  | "fields.demandas"
  | "fields.setorizacao"
  | "fields.mapa"
  | "fields.painel"
  | "fields.relatorio"
  | "credenciais.escolas.view"
  | "credenciais.escolas.manage"
  | "saresp.view"
  | "gestao.saresp"
  | "gestao.apoiousuario"
  | "calendario.seintec.view"
  | "logins.view"
  | "fields.central.view"
  | "inventario.field.view"
  | "inventario.field.manage"

const PERMISSOES_ANALISTA: Permission[] = [
    "dashboard.view",
    "chamados.view",
    "chamados.ure.create",
    "gestaoChamados.view",
    "relatorios.view",
    "escolas.view",
    "calendar.view",
    "fields.view",
    "dashboard.escolar",
    "agenda.field",
    "intoperacional.field",
    "inventario.view",
    "inventario.vgeral",
    "apoio.usuario",
    "tutoriais.populares",
    "painel.chamados",
    "toners.view",
    "toners.entrada",
    "toners.saida",
    "toners.historico",
    "edu.monitor",
    "segundo.link",
    "fields.mapa",
    "fields.painel",
    "fields.relatorio",
    "credenciais.escolas.view",
    "saresp.view",
    "calendario.seintec.view",
  ]

export const rolePermissions: Record<Role, Permission[]> = {
  admin: [
    "fields.feedbacks.view",
    "assistente.view",
    "inventario.field.view",
    "inventario.field.manage",
    "dashboard.view",
    "usuarios.view",
    "usuarios.create",
    "chamados.view",
    "chamados.ure.create",
    "chamados.escola.create",
    "gestaoChamados.view",
    "relatorios.view",
    "escolas.view",
    "calendar.view",
    "fields.view",
    "fields.recomendacoes.view",
    "escolas.manage",
    "dashboard.escolar",
    "agenda.field",
    "intoperacional.field",
    "inventario.view",
    "inventario.vgeral",
    "apoio.usuario",
    "tutoriais.populares",
    "painel.chamados",
    "avisos.view",
    "toners.view",
    "toners.entrada",
    "toners.saida",
    "toners.historico",
    "edu.monitor",
    "segundo.link",
    "avaliacoes.field",
    "gestao.equipamentos",
    "fields.demandas",
    "fields.setorizacao",
    "fields.mapa",
    "fields.painel",
    "fields.relatorio",
    "credenciais.escolas.manage",
    "credenciais.escolas.view",
    "saresp.view",
    "gestao.saresp",
    "gestao.apoiousuario",
    "calendario.seintec.view",
    "logins.view",
    "fields.central.view",
  ],
  analista: PERMISSOES_ANALISTA,
  chefia_ure: [
    "dashboard.view",
    "chamados.view",
    "chamados.ure.create",
    "escolas.view",
    "calendar.view",
    "dashboard.escolar",
    "agenda.field",
    "apoio.usuario",
    "painel.chamados",
    "toners.historico",
    "edu.monitor",
    "segundo.link",
    "fields.painel",
    "fields.mapa",
    "inventario.vgeral",
    "calendario.seintec.view",
  ],
  gestao_escolas: [
    "dashboard.view",
    "chamados.view",
    "chamados.escola.create",
    "calendar.view",
    "agenda.field",
    "inventario.view",
    "apoio.usuario",
    "painel.chamados",
    "segundo.link",
    "fields.painel",
    "fields.mapa",
  ],
  dirigente: [
    "inventario.field.view",
    "dashboard.view",
    "chamados.view",
    "chamados.ure.create",
    "relatorios.view",
    "escolas.view",
    "calendar.view",
    "dashboard.escolar",
    "fields.view",
    "fields.recomendacoes.view",
    "agenda.field",
    "intoperacional.field",
    "inventario.view",
    "inventario.vgeral",
    "apoio.usuario",
    "tutoriais.populares",
    "painel.chamados",
    "toners.view",
    "toners.historico",
    "edu.monitor",
    "segundo.link",
    "avaliacoes.field",
    "fields.painel",
    "fields.mapa",
    "calendario.seintec.view",
    "fields.central.view",
  ],
  seintec: [
    "fields.feedbacks.view",
    "assistente.view",
    "inventario.field.view",
    "dashboard.view",
    "chamados.view",
    "chamados.ure.create",
    "gestaoChamados.view",
    "relatorios.view",
    "escolas.view",
    "escolas.manage",
    "calendar.view",
    "dashboard.escolar",
    "fields.view",
    "fields.recomendacoes.view",
    "agenda.field",
    "intoperacional.field",
    "inventario.view",
    "inventario.vgeral",
    "apoio.usuario",
    "tutoriais.populares",
    "painel.chamados",
    "avisos.view",
    "toners.view",
    "toners.entrada",
    "toners.saida",
    "toners.historico",
    "edu.monitor",
    "segundo.link",
    "avaliacoes.field",
    "gestao.equipamentos",
    "fields.demandas",
    "fields.mapa",
    "fields.painel",
    "fields.relatorio",
    "credenciais.escolas.manage",
    "credenciais.escolas.view",
    "saresp.view",
    "gestao.saresp",
    "gestao.apoiousuario",
    "calendario.seintec.view",
    "fields.central.view",
  ],
  field: [...PERMISSOES_ANALISTA, "inventario.field.view"],
}

export function can(role: Role, permission: Permission) {
  return rolePermissions[role]?.includes(permission) ?? false
}
