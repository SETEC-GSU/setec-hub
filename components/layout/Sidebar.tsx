import { getUser } from "@/lib/getUser"
import { canAccess } from "@/lib/canAccess"
import { NOME_ASSISTENTE } from "@/lib/assistente/config"
import { PERMISSAO_PAINEL_PLENO, ROTA_PAINEL_PLENO } from "@/lib/fields/painel-pleno"
import { podeVerCentralRelatorios, PERMISSAO_CENTRAL_RELATORIOS } from "@/lib/relatorios/acesso"
import SidebarClient, {
  type SidebarItem,
  type SidebarSection,
} from "./SidebarClient"

type CanAccessRole = Parameters<typeof canAccess>[0]
type CanAccessPermission = Parameters<typeof canAccess>[1]
type AppUserMinimal = { role: string }

function getDevFallbackUser(): AppUserMinimal | null {
  if (process.env.NODE_ENV === "production") return null
  return { role: "admin" }
}

function safeCanAccess(role: string, permission: string) {
  try {
    return canAccess(role as CanAccessRole, permission as CanAccessPermission)
  } catch {
    return false
  }
}

export default async function Sidebar() {
  const authenticatedUser = await getUser()
  const user = authenticatedUser || getDevFallbackUser()
  if (!user?.role) return null
  const userRole = String(user.role || "")
  const primaryItems: SidebarItem[] = [

    {
      href: "/calendario-seintec",
      label: "Calendário SEINTEC–SETEC",
      icon: "📅",
      permission: "calendario.seintec.view",
    },
    {
      href: "/assistente",
      label: NOME_ASSISTENTE,
      icon: "✦",
      permission: "assistente.view",
    },
    {
      href: "/fields/inventario",
      label: "Inventário Field",
      icon: "🧰",
      permission: "inventario.field.view",
    },
  ]
  const sections: SidebarSection[] = [
    {
      title: "🎫 Chamados",
      items: [
        {
          href: "/chamados",
          label: "Abra um chamado",
          icon: "🎫",
          permission: "chamados.view",
        },
        {
          href: "/painel-chamados",
          label: "Painel de Chamados",
          icon: "📋",
          permission: "painel.chamados",
        },
        {
          href: "/gestao-chamados",
          label: "Gestão de Chamados",
          icon: "🛠️",
          permission: "gestaoChamados.view",
        },
      ],
    },
    {
      title: "📚 Apoio ao Usuário",
      items: [
        {
          href: "/apoio-usuario",
          label: "Base de Conhecimento",
          icon: "📚",
          permission: "apoio.usuario",
        },
        {
          href: "/tutoriais-populares",
          label: "Tutoriais Populares",
          icon: "📊",
          permission: "tutoriais.populares",
        },
      ],
    },
    {
      title: "🏫 Escolas",
      items: [
        {
          href: "/escolas",
          label: "Painel Escolar",
          icon: "🏫",
          permission: "escolas.view",
        },
        {
          href: "/dashboard-escolar",
          label: "Dashboard Escolar",
          icon: "📊",
          permission: "dashboard.escolar",
        },
      ],
    },
    {
      title: "💻 Equipamentos",
      items: [
        {
          href: "/inventario",
          label: "Inventário Tecnológico",
          icon: "🖥️",
          permission: "inventario.view",
        },
        {
          href: "/inventario/visao-geral",
          label: "Visão Geral",
          icon: "📈",
          permission: "inventario.vgeral",
        },
        {
          href: "/saresp",
          label: "SARESP Digital",
          icon: "📝",
          permission: "saresp.view",
        },
      ],
    },
    {
      title: "🛜 Conectividade",
      items: [
        {
          href: "/segundo-link",
          label: "Segundo Link",
          icon: "🔗",
          permission: "segundo.link",
        },
      ],
    },
    {
      title: "📡 Fields",
      items: [
        {
          href: "/fields",
          label: "Atendimento",
          icon: "🧑‍🔧",
          permission: "fields.view",
        },
        {
          href: "/fields/recomendacoes",
          label: "Assistente de Atendimentos",
          icon: "🧭",
          permission: "fields.recomendacoes.view",
        },
        {
          href: "/fields/feedbacks",
          label: "Feedbacks Fields",
          icon: "💬",
          permission: "fields.feedbacks.view",
        },
        {
          href: "/fields/central-relatorios",
          label: "Central de Relatórios",
          icon: "📊",
          permission: PERMISSAO_CENTRAL_RELATORIOS,
        },
        {
          href: "/fields/relatorio-tecnico",
          label: "Relatório - Equipamentos",
          icon: "📋",
          permission: "fields.relatorio",
        },
        {
          href: "/fields/relatorio-redes",
          label: "Relatório - Redes",
          icon: "🛜",
          permission: "fields.relatorio",
        },
        {
          href: "/fields/agenda-field",
          label: "Agenda",
          icon: "📅",
          permission: "agenda.field",
        },
        {
          href: "/fields/avaliacoes",
          label: "Avaliações",
          icon: "⭐",
          permission: "avaliacoes.field",
        },
        {
          href: "/fields/mapa-field",
          label: "Mapa",
          icon: "🗺️",
          permission: "fields.mapa",
        },
        {
          href: "/fields/painel-setorizacao",
          label: "Painel - Setorização",
          icon: "🚗",
          permission: "fields.mapa",
        },
        {
          href: "/fields/demandas",
          label: "Cadastro de Demandas",
          icon: "✅",
          permission: "fields.demandas",
        },
        {
          href: "/fields/credenciais-escolas",
          label: "Credenciais Escolares",
          icon: "🔐",
          permission: "credenciais.escolas.view",
        },
      ],
    },
    {
      title: "🖨️ Impressoras - URE",
      items: [
        {
          href: "/toners",
          label: "Painel Geral",
          icon: "🖨️",
          permission: "toners.view",
        },
        {
          href: "/toners/entrada",
          label: "Registrar Entrada",
          icon: "📦",
          permission: "toners.entrada",
        },
        {
          href: "/toners/saida",
          label: "Registrar Saída",
          icon: "➖",
          permission: "toners.saida",
        },
        {
          href: "/toners/movimentacoes",
          label: "Histórico de Toners",
          icon: "📜",
          permission: "toners.historico",
        },
      ],
    },
    {
      title: "⚙️ Gestão",
      items: [
        {
          href: "/gestao-escolas",
          label: "Gestão de Escolas",
          icon: "🏫",
          permission: "escolas.manage",
        },
        {
          href: "/usuarios",
          label: "Gestão de Usuários",
          icon: "👥",
          permission: "usuarios.view",
        },
        {
          href: "/admin/acessos",
          label: "Monitor de Acessos",
          icon: "🛡️",
          permission: "logins.view",
        },
        {
          href: "/gestao-equipamentos",
          label: "Gestão de Equipamentos",
          icon: "💻",
          permission: "gestao.equipamentos",
        },
        {
          href: "/saresp/gestao",
          label: "Gestão SARESP",
          icon: "📝",
          permission: "gestao.saresp",
        },
        {
          href: "/fields/credenciais-escolas/gestao",
          label: "Gestão de Credenciais",
          icon: "🔐",
          permission: "credenciais.escolas.manage",
        },
        {
          href: "/fields/setorizacao",
          label: "Setorização - FIELD",
          icon: "📋",
          permission: "fields.setorizacao",
        },
        {
          href: "/apoio-usuario/gestao",
          label: "Gestão do Apoio ao Usuário",
          icon: "📚",
          permission: "gestao.apoiousuario",
        },
        {
          href: "/avisos",
          label: "Gestão de Avisos",
          icon: "⚠️",
          permission: "avisos.view",
        },
      ],
    },
    {
      title: "🧠 Visão Estratégica",
      items: [
        {
          href: "/relatorios",
          label: "SETEC DataHub",
          icon: "📈",
          permission: "relatorios.view",
        },
        {
          href: ROTA_PAINEL_PLENO,
          label: "Painel de Atividades Pleno",
          icon: "📊",
          permission: PERMISSAO_PAINEL_PLENO,
        },
        {
          href: "/edumonitor",
          label: "EduMonitor",
          icon: "📊",
          permission: "edu.monitor",
        },
      ],
    },
  ]

  const filteredSections = sections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) =>
          (item.href === "/fields/central-relatorios"
            ? podeVerCentralRelatorios(authenticatedUser?.role)
            : safeCanAccess(userRole, item.permission)) &&
          (item.permission !== "logins.view" ||
            authenticatedUser?.role === "admin"),
      ),
    }))
    .filter((section) => section.items.length > 0)

  return (
    <SidebarClient
      sections={filteredSections}
      primaryItems={primaryItems.filter((item) =>
        safeCanAccess(userRole, item.permission),
      )}
      showHome={safeCanAccess(userRole, "dashboard.view")}
      userRole={userRole}
    />
  )
}
