"use client"
import { Children, cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react"
import { CalendarDays, CheckCheck, ClipboardList, Download, History, Plus, RefreshCw, Save, Trash2 } from "lucide-react"
import type { AcaoFeedback, DadosFeedback, EstadoFeedback, Feedback, HistoricoFeedback, SnapshotFeedback, TecnicoFeedback } from "@/lib/fields-feedback/types"
import { LABEL_STATUS } from "@/lib/fields-feedback/types"
import { dataFeedback, editarFeedback, hojeFeedback, periodoCompetencia, validarDadosFeedback } from "@/lib/fields-feedback/modelo"
import { roteiroFeedback } from "@/lib/fields-feedback/analise"
import ModalFeedback from "./ModalFeedback"
import IndicadoresFeedback from "./IndicadoresFeedback"
import { baixarFeedback, consultarFeedback, FalhaFeedback } from "./client"
import styles from "./Feedbacks.module.css"

const CAMPOS_HISTORICO: Record<string, string> = { tecnico_nome: "Técnico", competencia: "Competência", tipo: "Tipo", status: "Situação", modalidade: "Modalidade", inicio: "Data e horário", duracao_min: "Duração", local: "Local", link_reuniao: "Link da reunião", participantes: "Participantes", periodo_inicio: "Início da análise", periodo_fim: "Fim da análise", pauta: "Roteiro", relato: "Registro da conversa", escuta: "Manifestação do técnico", acoes: "Plano de acompanhamento", motivo_cancelamento: "Motivo do cancelamento", indicadores: "Indicadores atualizados" }
function inicial(nome: string): DadosFeedback {
  const competencia = hojeFeedback().slice(0, 7), periodo = periodoCompetencia(competencia)
  return { id: crypto.randomUUID(), operacao: crypto.randomUUID(), versao: 0, tecnico_id: "", competencia, tipo: "mensal", status: "rascunho", modalidade: "teams", inicio_local: "", duracao_min: 45, local: "", link_reuniao: "", participantes: nome, periodo_inicio: periodo.inicio, periodo_fim: periodo.fim, pauta: "", relato: "", escuta: "", acoes: [], motivo_cancelamento: "", atualizar_indicadores: false }
}
function assinaturaEdicao(dados: DadosFeedback) { const { operacao: _op, ...resto } = dados; return JSON.stringify(resto) }
function valorHistorico(valor: unknown): string {
  if (valor == null || valor === "") return "Não informado"
  if (Array.isArray(valor)) return valor.map(v => v && typeof v === "object" && "descricao" in v ? `${v.descricao} · ${v.responsavel} · ${v.prazo} · ${v.status}` : String(v)).join("\n") || "Nenhuma ação"
  return typeof valor === "object" ? JSON.stringify(valor, null, 2) : String(valor)
}
export default function EditorFeedback({ registro, tecnicos, nomeUsuario, fechar, salvo }: { registro: Feedback | null; tecnicos: TecnicoFeedback[]; nomeUsuario: string; fechar: () => void; salvo: (registro: Feedback) => void }) {
  const [referencia, setReferencia] = useState(registro), [dados, setDados] = useState<DadosFeedback>(() => registro ? editarFeedback(registro) : inicial(nomeUsuario))
  const original = useRef<DadosFeedback>(dados), [snapshot, setSnapshot] = useState<SnapshotFeedback | null>(registro?.snapshot || null)
  const [aba, setAba] = useState<"agenda" | "indicadores" | "conversa" | "historico">("agenda")
  const [ocupado, setOcupado] = useState<"snapshot" | "salvar" | "pdf" | "versao" | null>(null), [erro, setErro] = useState(""), [aviso, setAviso] = useState("")
  const [descartar, setDescartar] = useState(false), [cancelando, setCancelando] = useState(false), [conflito, setConflito] = useState(false)
  const [historico, setHistorico] = useState<HistoricoFeedback[]>([]), [historicoPronto, setHistoricoPronto] = useState(false), [historicoLoading, setHistoricoLoading] = useState(false), [historicoMais, setHistoricoMais] = useState(false), [historicoErro, setHistoricoErro] = useState("")
  const [anteriores, setAnteriores] = useState<Array<Pick<Feedback, "id" | "competencia" | "inicio" | "acoes" | "totais">>>([])
  const ativo = useRef(true), trava = useRef(false), consulta = useRef<AbortController | null>(null), ultimaGravacao = useRef<{ assinatura: string; operacao: string } | null>(null)
  const concluido = referencia?.status === "realizado", cancelado = referencia?.status === "cancelado"
  const alterado = assinaturaEdicao(dados) !== assinaturaEdicao(original.current)
  const nomeTecnico = tecnicos.find(t => t.id === dados.tecnico_id)?.nome || referencia?.tecnico_nome || "Novo feedback"
  const indicadorCorresponde = !!snapshot && snapshot.tecnico.id === dados.tecnico_id && snapshot.periodo.inicio === dados.periodo_inicio && snapshot.periodo.fim === dados.periodo_fim
  useEffect(() => { ativo.current = true; return () => { ativo.current = false; consulta.current?.abort() } }, [])
  useEffect(() => {
    if (!dados.tecnico_id) { setAnteriores([]); return }
    const c = new AbortController()
    void consultarFeedback<typeof anteriores>({ acao: "anteriores", tecnico: dados.tecnico_id, ignorar: dados.id }, c.signal).then(r => { if (!c.signal.aborted) setAnteriores(r) }).catch(() => { if (!c.signal.aborted) setAnteriores([]) })
    return () => c.abort()
  }, [dados.tecnico_id, dados.id])
  function mudar<K extends keyof DadosFeedback>(campo: K, valor: DadosFeedback[K]) { setDados(d => ({ ...d, [campo]: valor })); setErro(""); setAviso("") }
  function solicitarFechamento() { if (ocupado) return; if (alterado) setDescartar(true); else fechar() }
  async function preparar() {
    if (trava.current) return
    if (!dados.tecnico_id) { setErro("Selecione o técnico ativo antes de preparar o encontro."); setAba("agenda"); return }
    trava.current = true; setOcupado("snapshot"); setErro(""); setAviso("")
    consulta.current?.abort(); const c = new AbortController(); consulta.current = c
    try {
      const r = await consultarFeedback<SnapshotFeedback>({ acao: "preparar", tecnico: dados.tecnico_id, inicio: dados.periodo_inicio, fim: dados.periodo_fim }, c.signal)
      if (!ativo.current || c.signal.aborted) return
      setSnapshot(r); setDados(d => ({ ...d, pauta: d.pauta || roteiroFeedback(r), atualizar_indicadores: true })); setAba("indicadores")
      setAviso("Indicadores consultados. O roteiro pode ser ajustado para a conversa.")
    } catch (e) { if (ativo.current && !c.signal.aborted) setErro(e instanceof Error ? e.message : "Não foi possível preparar o encontro.") }
    finally { trava.current = false; if (ativo.current) setOcupado(null) }
  }
  async function salvar(status: EstadoFeedback) {
    if (trava.current) return
    setErro(""); setAviso("")
    let payload: DadosFeedback
    try { payload = validarDadosFeedback({ ...dados, status, atualizar_indicadores: concluido ? false : dados.atualizar_indicadores, pauta: dados.pauta || (indicadorCorresponde ? roteiroFeedback(snapshot!) : "") }) }
    catch (e) { setErro(e instanceof Error ? e.message : "Confira o preenchimento."); return }
    if (!payload.tecnico_id && !referencia) { setErro("Selecione um técnico ativo."); setAba("agenda"); return }
    const assinatura = assinaturaEdicao(payload)
    if (!ultimaGravacao.current || ultimaGravacao.current.assinatura !== assinatura) ultimaGravacao.current = { assinatura, operacao: crypto.randomUUID() }
    payload.operacao = ultimaGravacao.current.operacao
    trava.current = true; setOcupado("salvar"); consulta.current?.abort(); const c = new AbortController(); consulta.current = c
    const timer = setTimeout(() => c.abort(), 45000)
    try {
      const r = await fetch("/api/fields/feedbacks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: c.signal, cache: "no-store" })
      const resposta = await r.json().catch(() => null)
      if (!r.ok) throw new FalhaFeedback(resposta?.erro || "Não foi possível salvar o feedback.", r.status)
      if (!resposta?.id) throw new Error("Não foi possível conferir a confirmação da gravação.")
      if (ativo.current) salvo(resposta as Feedback)
    } catch (e) {
      if (ativo.current) { setConflito(e instanceof FalhaFeedback && e.status === 409); setErro(c.signal.aborted ? "A confirmação demorou. Seu preenchimento foi mantido. Você pode tentar salvar novamente; a mesma gravação será reconhecida para evitar duplicação." : e instanceof Error ? e.message : "Não foi possível confirmar a gravação.") }
    } finally { clearTimeout(timer); trava.current = false; if (ativo.current) setOcupado(null) }
  }
  async function reconciliar() {
    if (trava.current || !referencia) return
    trava.current = true; setOcupado("versao")
    try {
      const atual = await consultarFeedback<Feedback>({ acao: "detalhe", id: dados.id }), base = editarFeedback(atual), merged = { ...base } as Record<string, unknown>, compartilhados: string[] = []
      for (const k of Object.keys(dados) as (keyof DadosFeedback)[]) {
        if (["id", "operacao", "versao"].includes(k)) continue
        if (JSON.stringify(dados[k]) !== JSON.stringify(original.current[k])) { merged[k] = dados[k]; if (JSON.stringify(base[k]) !== JSON.stringify(original.current[k])) compartilhados.push(CAMPOS_HISTORICO[k] || k) }
      }
      original.current = base; setReferencia(atual); setDados(merged as DadosFeedback); setSnapshot(atual.snapshot); setConflito(false); setErro("")
      setAviso(compartilhados.length ? `Referência atualizada. Revise os campos alterados também por outra pessoa: ${compartilhados.join(", ")}. Seus valores foram preservados nesses campos.` : "Referência atualizada. Seus campos editados foram preservados; os demais incorporaram a versão mais recente.")
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível consultar a versão atual.") }
    finally { trava.current = false; if (ativo.current) setOcupado(null) }
  }
  async function carregarHistorico(mais = false) {
    if (!referencia || historicoLoading) return
    setHistoricoLoading(true); setHistoricoErro("")
    try { const itens = await consultarFeedback<HistoricoFeedback[]>({ acao: "historico", id: referencia.id, ...(mais && historico.length ? { antes: historico[historico.length - 1].id } : {}) }); if (!ativo.current) return; setHistorico(h => mais ? [...h, ...itens.slice(0, 20)] : itens.slice(0, 20)); setHistoricoMais(itens.length > 20); setHistoricoPronto(true) }
    catch (e) { if (ativo.current) setHistoricoErro(e instanceof Error ? e.message : "Não foi possível consultar o histórico.") }
    finally { if (ativo.current) setHistoricoLoading(false) }
  }
  function abrirAba(value: typeof aba) { setAba(value); if (value === "historico" && !historicoPronto) void carregarHistorico() }
  async function pdf() { if (!referencia || trava.current) return; trava.current = true; setOcupado("pdf"); setErro(""); try { await baixarFeedback({ id: referencia.id, versao: referencia.versao }); if (ativo.current) setAviso("PDF preparado para download com a versão salva do feedback.") } catch (e) { if (ativo.current) setErro(e instanceof Error ? e.message : "Falha na geração.") } finally { trava.current = false; if (ativo.current) setOcupado(null) } }
  function alterarAcao(id: string, campo: keyof AcaoFeedback, valor: string) { mudar("acoes", dados.acoes.map(a => a.id === id ? { ...a, [campo]: valor } : a)) }
  const tabs = <nav className={styles.tabs} aria-label="Seções do feedback">{([
    ["agenda", "Agendamento", CalendarDays], ["indicadores", "Indicadores e roteiro", ClipboardList], ["conversa", "Conversa e ações", CheckCheck], ["historico", "Histórico", History],
  ] as const).map(([id, label, Icon]) => <button key={id} role="tab" aria-selected={aba === id} className={styles.tab} type="button" onClick={() => abrirAba(id)}><Icon size={15} />{label}</button>)}</nav>
  const busy = !!ocupado
  return <ModalFeedback secao={aba} titulo={nomeTecnico} subtitulo={<><span className={styles.badge} data-status={referencia?.status || "rascunho"}>{LABEL_STATUS[referencia?.status || "rascunho"]}</span> <span>Competência {dados.competencia.split("-").reverse().join("/")}</span></>} fechar={solicitarFechamento} ocupado={busy} tabs={tabs} rodape={<>
    {descartar ? <div className={styles.notice} style={{ width: "100%" }}><strong>Há alterações não salvas.</strong><p>Deseja continuar preenchendo ou descartar essas alterações?</p><div className={styles.actions}><button className={styles.button} onClick={() => setDescartar(false)}>Continuar preenchendo</button><button className={`${styles.button} ${styles.danger}`} onClick={fechar}>Descartar e fechar</button></div></div> : <>
      <span className={styles.hint}>{ocupado === "salvar" ? "Salvando encontro e calendário…" : cancelado ? "Registro cancelado preservado para consulta." : concluido ? "Indicadores preservados. Acompanhe as ações e complemente o registro." : "Agendamento integrado ao calendário SEINTEC–SETEC."}</span>
      <div className={styles.actions}><button className={styles.button} disabled={busy} onClick={solicitarFechamento}>Fechar</button>{referencia && <button className={styles.button} disabled={busy} onClick={() => void pdf()}><Download size={15} />{ocupado === "pdf" ? "Gerando…" : "Gerar PDF"}</button>}
        {!cancelado && (cancelando ? <><button className={styles.button} disabled={busy} onClick={() => setCancelando(false)}>Voltar</button><button className={`${styles.button} ${styles.danger}`} disabled={busy} onClick={() => void salvar("cancelado")}>Confirmar cancelamento</button></> : <>
          {concluido ? <button className={`${styles.button} ${styles.primary}`} disabled={busy} onClick={() => void salvar("realizado")}><Save size={15} />Salvar complemento</button> : <><button className={styles.button} disabled={busy} onClick={() => void salvar(referencia?.status || "rascunho")}><Save size={15} />{referencia?.status === "agendado" ? "Salvar alterações" : "Salvar rascunho"}</button><button className={`${styles.button} ${styles.primary}`} disabled={busy} onClick={() => void salvar(aba === "conversa" ? "realizado" : "agendado")}>{aba === "conversa" ? <CheckCheck size={15} /> : <CalendarDays size={15} />}{aba === "conversa" ? "Concluir feedback" : "Agendar encontro"}</button></>}
        </>)}
      </div></>}
  </>}>
    {erro && <div role="alert" className={styles.error}>{erro}{conflito && referencia && <p><button type="button" disabled={busy} className={styles.button} onClick={() => void reconciliar()}>Atualizar referência mantendo meus campos</button></p>}</div>}
    {aviso && <div role="status" className={styles.notice}>{aviso}</div>}
    {cancelando && <section className={`${styles.section} ${styles.error}`}><label className={styles.label}>Motivo do cancelamento<textarea className={styles.textarea} maxLength={1000} value={dados.motivo_cancelamento} onChange={e => mudar("motivo_cancelamento", e.target.value)} placeholder="Registre o motivo. O histórico e o evento no calendário serão preservados." /></label></section>}
    {aba === "agenda" && <><fieldset disabled={busy || cancelado} className={styles.formFields}>
      <div className={styles.formGrid}><Campo nome="Técnico Field"><select className={styles.input} disabled={concluido} value={dados.tecnico_id} onChange={e => mudar("tecnico_id", e.target.value)}><option value="">Selecione um técnico ativo</option>{tecnicos.filter(t => t.ativo || t.id === dados.tecnico_id).map(t => <option key={t.id} value={t.id}>{t.nome}{!t.ativo ? " (inativo)" : ""}</option>)}</select></Campo><Campo nome="Competência"><input className={styles.input} type="month" disabled={concluido} value={dados.competencia} onChange={e => { const c = e.target.value; if (!c) { mudar("competencia", c); return } const p = periodoCompetencia(c); setDados(d => ({ ...d, competencia: c, periodo_inicio: p.inicio, periodo_fim: p.fim })) }} /></Campo>
        <Campo nome="Tipo de encontro"><select className={styles.input} disabled={concluido} value={dados.tipo} onChange={e => mudar("tipo", e.target.value as DadosFeedback["tipo"])}><option value="mensal">Feedback mensal</option><option value="acompanhamento">Acompanhamento adicional</option></select></Campo><Campo nome="Modalidade"><select className={styles.input} value={dados.modalidade} onChange={e => mudar("modalidade", e.target.value as DadosFeedback["modalidade"])}><option value="teams">Microsoft Teams</option><option value="presencial">Presencial</option></select></Campo>
        <Campo nome="Data e horário · Brasília"><input className={styles.input} disabled={concluido} type="datetime-local" value={dados.inicio_local} onChange={e => mudar("inicio_local", e.target.value)} /></Campo><Campo nome="Duração"><select className={styles.input} disabled={concluido} value={dados.duracao_min} onChange={e => mudar("duracao_min", Number(e.target.value))}>{[15, 30, 45, 60, 90, 120, 180, 240].map(n => <option key={n} value={n}>{n} minutos</option>)}</select></Campo>
        <div className={styles.span2}>{dados.modalidade === "teams" ? <Campo nome="Link da reunião no Teams · opcional"><input className={styles.input} type="url" maxLength={2000} value={dados.link_reuniao} onChange={e => mudar("link_reuniao", e.target.value)} placeholder="Cole o link da reunião criada no Teams" /><span className={styles.hint}>O Hub registra o encontro no calendário interno. O link é informado por quem organiza a reunião no Teams.</span></Campo> : <Campo nome="Local do encontro"><input className={styles.input} maxLength={250} value={dados.local} onChange={e => mudar("local", e.target.value)} placeholder="Ex.: URE Guarulhos Sul · sala da SETEC" /></Campo>}</div>
        <div className={styles.span2}><Campo nome="Participantes"><input className={styles.input} maxLength={1500} value={dados.participantes} onChange={e => mudar("participantes", e.target.value)} placeholder="Gestão SETEC, analista pleno e técnico Field" /></Campo></div>
      </div><section className={styles.section}><h3 className={styles.sectionTitle}>Período dos indicadores</h3><div className={styles.formGrid}><Campo nome="Início da análise"><input className={styles.input} disabled={concluido} type="date" value={dados.periodo_inicio} onChange={e => mudar("periodo_inicio", e.target.value)} /></Campo><Campo nome="Fim da análise"><input className={styles.input} disabled={concluido} type="date" value={dados.periodo_fim} onChange={e => mudar("periodo_fim", e.target.value)} /></Campo></div><p className={styles.hint}>A competência organiza o feedback. O período acima define quais chamados entram nos indicadores.</p>{!concluido && <button type="button" className={`${styles.button} ${styles.primary}`} onClick={() => void preparar()} disabled={busy}><RefreshCw size={15} />{ocupado === "snapshot" ? "Consultando dados…" : "Preparar indicadores e roteiro"}</button>}</section>
    </fieldset><div className={styles.notice}>O evento no calendário contém apenas o agendamento e o link da reunião. O registro da conversa e os combinados ficam nesta página, com acesso de admin e SEINTEC.</div>{referencia && !concluido && !cancelado && <button type="button" className={`${styles.button} ${styles.danger}`} disabled={busy} onClick={() => setCancelando(true)}>Cancelar encontro</button>}{referencia?.motivo_cancelamento && <div className={styles.notice}><strong>Cancelamento:</strong> {referencia.motivo_cancelamento}</div>}</>}
    {aba === "indicadores" && <>{indicadorCorresponde ? <IndicadoresFeedback snapshot={snapshot!} /> : <div className={styles.empty}><ClipboardList size={26} style={{ margin: "auto" }} /><strong>Prepare a conversa com os dados do Hub</strong>Selecione o técnico e o período para consultar a carteira, os atendimentos e as pendências.<p><button className={`${styles.button} ${styles.primary}`} disabled={busy || concluido || cancelado} onClick={() => void preparar()}>Consultar indicadores</button></p></div>}{indicadorCorresponde && <section className={styles.section}><Campo nome="Roteiro da conversa · editável"><textarea className={styles.textarea} rows={18} maxLength={8000} disabled={busy || cancelado} value={dados.pauta || ""} onChange={e => mudar("pauta", e.target.value)} placeholder="Registre as perguntas e os tópicos que pretende abordar." /></Campo><p className={styles.hint}>O roteiro é uma sugestão baseada em regras e nos indicadores. Ajuste a abordagem às evidências e ao contexto do técnico.</p>{!dados.pauta && !cancelado && <button className={styles.button} disabled={busy} onClick={() => mudar("pauta", roteiroFeedback(snapshot!))}>Inserir roteiro sugerido</button>}{!concluido && !cancelado && <label className={styles.check}><input type="checkbox" checked={dados.atualizar_indicadores} onChange={e => mudar("atualizar_indicadores", e.target.checked)} />Atualizar os indicadores ao salvar. A conclusão do encontro sempre faz uma última conferência da base.</label>}</section>}</>}
    {aba === "conversa" && <fieldset disabled={busy || cancelado} className={styles.formFields}>
      {!!anteriores.length && <details className={styles.details}><summary>Combinados dos encontros anteriores</summary><div className={styles.detailsContent}>{anteriores.map(f => <div key={f.id}><strong>{f.competencia.slice(0, 7).split("-").reverse().join("/")} · {dataFeedback(f.inicio)}</strong>{f.acoes.length ? f.acoes.map(a => <p key={a.id}>{a.status === "concluida" ? "✓" : "○"} {a.descricao} · {a.responsavel} · {dataFeedback(a.prazo)}</p>) : <p>Nenhuma ação registrada.</p>}</div>)}</div></details>}
      <Campo nome="O que foi abordado no feedback"><textarea className={styles.textarea} rows={7} maxLength={12000} value={dados.relato} onChange={e => mudar("relato", e.target.value)} placeholder="Registre o contexto, os resultados reconhecidos, os pontos discutidos e os encaminhamentos. Obrigatório para concluir o encontro." /></Campo>
      <Campo nome="Manifestação do técnico · opcional"><textarea className={styles.textarea} rows={4} maxLength={6000} value={dados.escuta} onChange={e => mudar("escuta", e.target.value)} placeholder="Dificuldades relatadas, sugestões, necessidades de apoio e observações do técnico." /></Campo>
      <section className={styles.section}><div className={styles.inline}><div><h3 className={styles.sectionTitle}>Plano de acompanhamento</h3><p className={styles.hint}>Combine ações objetivas com responsável e prazo.</p></div><button type="button" className={styles.button} disabled={dados.acoes.length >= 20} onClick={() => mudar("acoes", [...dados.acoes, { id: crypto.randomUUID(), descricao: "", responsavel: nomeTecnico === "Novo feedback" ? nomeUsuario : nomeTecnico, prazo: "", status: "aberta" }])}><Plus size={16} />Adicionar ação</button></div><div className={styles.plan}>{dados.acoes.map((a, i) => <div className={styles.planItem} key={a.id}><div className={styles.planHeader}><span>AÇÃO {String(i + 1).padStart(2, "0")}</span><button type="button" className={`${styles.button} ${styles.iconButton}`} aria-label={`Remover ação ${i + 1}`} onClick={() => mudar("acoes", dados.acoes.filter(x => x.id !== a.id))}><Trash2 size={15} /></button></div><Campo nome="O que será feito"><textarea className={styles.textarea} rows={2} style={{ minHeight: 70 }} maxLength={500} value={a.descricao} onChange={e => alterarAcao(a.id, "descricao", e.target.value)} /></Campo><div className={styles.planGrid}><Campo nome="Responsável"><input className={styles.input} maxLength={120} value={a.responsavel} onChange={e => alterarAcao(a.id, "responsavel", e.target.value)} /></Campo><Campo nome="Prazo"><input className={styles.input} type="date" value={a.prazo} onChange={e => alterarAcao(a.id, "prazo", e.target.value)} /></Campo><Campo nome="Situação"><select className={styles.input} value={a.status} onChange={e => alterarAcao(a.id, "status", e.target.value)}><option value="aberta">Aberta</option><option value="em_andamento">Em acompanhamento</option><option value="concluida">Concluída</option></select></Campo></div></div>)}</div>{!dados.acoes.length && <p className={styles.muted}>Nenhuma ação adicionada. Inclua os combinados que exigem acompanhamento.</p>}</section>
    </fieldset>}
    {aba === "historico" && <>{!referencia ? <div className={styles.empty}>O histórico estará disponível após a primeira gravação.</div> : <><p className={styles.muted}>Cadastrado por {referencia.criado_nome} em {dataFeedback(referencia.created_at, true)}. Última atualização por {referencia.atualizado_nome} em {dataFeedback(referencia.updated_at, true)}.</p>{historicoErro && <p role="alert" className={styles.error}>{historicoErro}</p>}<button className={styles.button} disabled={historicoLoading} onClick={() => void carregarHistorico()}><RefreshCw size={15} />{historicoLoading ? "Consultando…" : "Atualizar histórico"}</button>{historico.map(h => <section className={styles.history} key={h.id}><strong>{h.acao} · {h.usuario_nome}</strong><p>{dataFeedback(h.registrado_em, true)} · {h.usuario_role.toUpperCase()}</p><details className={styles.details}><summary>Ver alterações registradas</summary><div className={styles.detailsContent}>{Object.entries(h.alteracoes).map(([k, valor]) => { const v = valor as { antes?: unknown; depois?: unknown; gerado_em?: string }; return <div key={k}><strong>{CAMPOS_HISTORICO[k] || k}</strong>{k === "indicadores" ? <p>Captura em {dataFeedback(v.gerado_em, true)}</p> : <><p>Antes: {valorHistorico(v.antes)}</p><p>Depois: {valorHistorico(v.depois)}</p></>}</div> })}</div></details></section>)}{historicoMais && <button className={styles.button} disabled={historicoLoading} onClick={() => void carregarHistorico(true)}>Carregar mais alterações</button>}</>}</>}
  </ModalFeedback>
}
function Campo({ nome, children }: { nome: string; children: ReactNode }) {
  const id = useId()
  return <div className={styles.label}><label htmlFor={id}>{nome}</label>{Children.map(children, child => isValidElement(child) && ["input", "select", "textarea"].includes(String(child.type)) ? cloneElement(child as ReactElement<{ id?: string }>, { id }) : child)}</div>
}
