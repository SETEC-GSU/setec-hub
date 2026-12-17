"use client"

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { Send, Ticket } from "lucide-react"
import { createClient } from "@/lib/supabase"
import AnexosChamado from "./AnexosChamado"
import { validarArquivos } from "@/lib/chamados/anexos"
import { createChamado } from "@/app/(app)/chamados/actions"
import { encontrarServico, type OrigemChamado } from "@/lib/chamados/catalogo"
import { limparObservacoes, descricaoObrigatoria, roteiroObservacoes, servicoFormulario } from "@/lib/chamados/formulario"
import { validarPedido, type PedidoChamado } from "@/lib/chamados/validacao"
import { identificacaoCompleta, type DadosPerfilChamado } from "@/lib/chamados/perfil"
import { IdentificacaoSolicitante, TituloSugerido } from "./DadosAberturaChamado"
import SeletorServico, { CamposServico } from "./SeletorServico"

const input = "min-h-12 w-full min-w-0 rounded-xl border border-slate-700 bg-[#0B1120] px-4 py-3 text-base text-white outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
type Feedback = { tipo: "success" | "error" | "info"; texto: string } | null

export default function FormularioChamado({ origem, perfil }: { origem: OrigemChamado; perfil: DadosPerfilChamado }) {
  const supabase = useMemo(() => createClient(), [])
  const inicial = () => ({ servico: "", titulo: "", nome: perfil.nome, unidade: perfil.unidade, descricao: "", ambiente: "" })
  const [form, setForm] = useState(inicial), [respostas, setRespostas] = useState<Record<string, Record<string, string>>>({})
  const [rascunhos, setRascunhos] = useState<Record<string, { titulo: string; descricao: string }>>({})
  const [arquivos, setArquivos] = useState<File[]>([]), [feedback, setFeedback] = useState<Feedback>(null)
  const [enviando, setEnviando] = useState(false), [versao, setVersao] = useState(0)
  const [criado, setCriado] = useState<{ id: string; codigo: string | null; titulo: string } | null>(null)
  const feedbackRef = useRef<HTMLDivElement>(null), observacoesRef = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { if (feedback) { feedbackRef.current?.focus({ preventScroll: true }); feedbackRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }) } }, [feedback])
  const trava = useRef(false), atuais = respostas[form.servico] || {}
  const servico = useMemo(() => {
    const original = encontrarServico(form.servico, origem)
    return original ? servicoFormulario(original, origem) : null
  }, [form.servico, origem])
  useEffect(() => {
    const ajustar = () => {
      const campo = observacoesRef.current
      if (!campo) return
      campo.style.height = "auto"
      campo.style.height = `${Math.max(112, Math.min(360, campo.scrollHeight + 2))}px`
    }
    ajustar(); window.addEventListener("resize", ajustar)
    return () => window.removeEventListener("resize", ajustar)
  }, [form.servico])
  const exigeDescricao = descricaoObrigatoria(form.servico, 3)
  const essenciais = servico ? { ...servico, campos: servico.campos.filter(c => !c.opcional) } : null
  const complementares = servico ? { ...servico, campos: servico.campos.filter(c => c.opcional) } : null
  function alterar<K extends keyof typeof form>(campo: K, valor: typeof form[K]) { setForm(f => ({ ...f, [campo]: valor })) }
  const [revisar, setRevisar] = useState(false)
  const formulario = useRef<HTMLFormElement>(null)
  const [escolhendo, setEscolhendo] = useState(false)
  const outro = form.servico === "outra"
  const erros: Record<string, string> = {}
  for (const campo of servico?.campos ?? []) {
    const v = (atuais[campo.id] || "").trim()
    if (!v && campo.opcional) continue
    const minimo = outro && campo.id === "motivo_outros" ? 1 : outro && campo.id === "assunto" ? 4 : 3
    if (!v) erros[campo.id] = campo.tipo === "select" ? "Escolha uma opção." : "Preencha este campo."
    else if (campo.tipo === "number") {
      if (!/^\d+$/.test(v) || +v < 1 || +v > 10000) erros[campo.id] = "Use um número inteiro de 1 a 10.000."
    } else if (campo.tipo !== "select" && campo.tipo !== "date" && v.length < minimo) {
      erros[campo.id] = `Escreva pelo menos ${minimo} caracteres.`
    }
  }
  if (servico && exigeDescricao && !outro && limparObservacoes(form.descricao, form.servico, origem).conteudo.trim().length === 0)
    erros.descricao = "Descreva o que você precisa."
  if (servico && (form.titulo.trim().length < 4 || form.titulo.length > 120)) erros.titulo = "Informe um título de 4 a 120 caracteres."
  if (form.nome.trim().length < 3 || form.nome.length > 120) erros.nome = "Confira o nome do solicitante."
  if (form.unidade.trim().length < (origem === "ure" ? 2 : 3) || form.unidade.length > 160)
    erros.unidade = origem === "ure" ? "Informe seu setor." : "Informe sua escola."
  const pendentes = Object.keys(erros)
  function irPara(id: string) {
    const el = formulario.current?.querySelector<HTMLElement>(`[data-pedido="${id}"]`)
    if (!el) return
    const detalhes = el.closest("details")
    if (detalhes) detalhes.open = true
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: "center" })
  }
  function selecionar(id: string) {
    if (id === form.servico) return
    setRevisar(false)
    const proximo = encontrarServico(id, origem), salvo = rascunhos[id]
    if (!proximo) return
    if (form.servico) setRascunhos(r => ({ ...r, [form.servico]: { titulo: form.titulo, descricao: form.descricao } }))
    setForm(f => ({ ...f, servico: id, titulo: salvo?.titulo ?? proximo.label,
      descricao: salvo?.descricao ?? roteiroObservacoes(id, origem) }))
    setFeedback(null)
  }
  function responder(campo: string, valor: string) { setRespostas(r => ({ ...r, [form.servico]: { ...(r[form.servico] || {}), [campo]: valor } })) }
  function pedido(): PedidoChamado { return { origem, servicoId: form.servico, titulo: outro && form.titulo === servico?.label ? (atuais.assunto || "").trim().slice(0,120) : form.titulo, nome: form.nome,
    unidade: form.unidade, ambiente: "", descricao: outro ? (atuais.motivo_outros || "") : form.descricao, respostas: atuais, compacto: true, versaoFormulario: 3 } }
  async function uploadArquivos(chamadoId: string) {
    const falhas: string[] = []
    for (const [index, file] of arquivos.entries()) {
      const safeName = file.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_+/g, "_")
      const path = `${chamadoId}/${Date.now()}_${index}_${Math.random().toString(36).slice(2)}_${safeName}`
      const { error: uploadError } = await supabase.storage.from("chamados-anexos").upload(path, file, { cacheControl: "3600", upsert: false })
      if (uploadError) { falhas.push(file.name); continue }
      const { data: urlData } = supabase.storage.from("chamados-anexos").getPublicUrl(path)
      const { error } = await supabase.from("chamados_anexos").insert({ chamado_id: chamadoId, url: urlData.publicUrl, nome_arquivo: file.name })
      if (error) falhas.push(file.name)
    }
    return falhas
  }
  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (escolhendo || !servico || trava.current || enviando) return
    setRevisar(true)
    if (pendentes.length) {
      setFeedback(null)
      requestAnimationFrame(() => irPara(pendentes[0]))
      return
    }
    const p = pedido(), erro = validarPedido(p) || validarArquivos(arquivos)
    if (erro) { setFeedback({ tipo: "error", texto: erro }); return }
    trava.current = true; setEnviando(true); setFeedback(null)
    try {
      const dados = new FormData()
      for (const [chave, valor] of Object.entries({ origem, servico_id: p.servicoId, titulo: p.titulo, nome: p.nome,
        [origem === "ure" ? "setor" : "escola"]: p.unidade, ambiente: p.ambiente, descricao: p.descricao,
        respostas: JSON.stringify(p.respostas), formulario_versao: "3" })) dados.set(chave, valor)
      const resultado = await createChamado(dados)
      if (!resultado.ok) { setFeedback({ tipo: "error", texto: resultado.erro }); return }
      setCriado(resultado.chamado)
      let falhas: string[] = []
      try { if (arquivos.length) falhas = await uploadArquivos(resultado.chamado.id) }
      catch { falhas = arquivos.map(f => f.name) }
      setRevisar(false); setForm(inicial()); setRespostas({}); setRascunhos({}); setArquivos([]); setVersao(v => v + 1)
      setFeedback({ tipo: falhas.length ? "info" : "success", texto: falhas.length
        ? `Chamado registrado. Não abra outro: alguns anexos não foram enviados (${falhas.join(", ")}).` : "Chamado registrado com sucesso. Você já pode acompanhar o atendimento." })
    } catch {
      setFeedback({ tipo: "error", texto: "Não foi possível confirmar o envio. Seus dados foram mantidos; consulte Meus Chamados antes de reenviar." })
    } finally { trava.current = false; setEnviando(false) }
  }

  const painel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = painel.current
    if (!el) return
    function ajustar() {
      if (!el) return
      const topo = el.getBoundingClientRect().top
      let limite = window.visualViewport?.height ?? window.innerHeight
      for (let pai = el.parentElement; pai && pai !== document.body; pai = pai.parentElement) {
        if (["hidden","clip","auto","scroll"].includes(getComputedStyle(pai).overflowY) && pai.clientHeight > 0)
          limite = Math.min(limite, pai.getBoundingClientRect().bottom)
      }
      el.style.maxHeight = Math.max(140, limite - Math.max(0,topo) - 8) + "px"
    }
    ajustar()
    window.addEventListener("resize", ajustar)
    window.visualViewport?.addEventListener("resize", ajustar)
    return () => {
      window.removeEventListener("resize", ajustar)
      window.visualViewport?.removeEventListener("resize", ajustar)
    }
  }, [])
  return <div ref={painel} role="region" aria-label="Abertura de chamado" tabIndex={0}
    style={{maxHeight:"calc(100dvh - 112px)", overflowY:"auto", scrollbarGutter:"stable", scrollbarColor:"#5998da #111c30"}}
    className="min-h-0 w-full overscroll-y-contain px-1 focus-visible:outline-sky-400">
    <main className="mx-auto w-full max-w-3xl space-y-5 pb-16 pt-2">
    <header className="flex items-start gap-3 px-1">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-blue-500/25 bg-blue-500/10 text-blue-300"><Ticket aria-hidden="true" size={22}/></span>
      <div><p className="text-xs font-semibold uppercase tracking-wider text-blue-300">{origem === "ure" ? "Atendimento URE" : "Atendimento às escolas"}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">Abrir chamado</h1><p className="mt-1 text-sm leading-relaxed text-slate-400">{identificacaoCompleta(form.nome, form.unidade, origem) ? "Seus dados já estão preenchidos." : "Escolha o pedido e confira os dados do solicitante."}</p></div>
    </header>
    {feedback && <div ref={feedbackRef} tabIndex={-1} role={feedback.tipo === "error" ? "alert" : "status"} className={`rounded-2xl border p-4 text-sm leading-relaxed ${feedback.tipo === "error" ? "border-red-500/30 bg-red-500/10 text-red-200" : "border-blue-500/30 bg-blue-500/10 text-blue-100"}`}>
      {feedback.texto}{criado && feedback.tipo !== "error" && <Link className="mt-3 block min-h-11 font-bold underline underline-offset-4" href={`/chamados/${criado.id}`}>Acompanhar chamado {criado.codigo ? `#${criado.codigo}` : ""}</Link>}
    </div>}
    <form ref={formulario} noValidate onSubmit={enviar}>
      <fieldset disabled={enviando} className="min-w-0 space-y-5 rounded-3xl border border-slate-800 bg-[#020617] p-4 sm:p-6">
        <legend className="sr-only">Abrir chamado {origem === "ure" ? "URE" : "escolar"}</legend>
        <SeletorServico key={`servico-${versao}`} origem={origem} value={form.servico} onChange={selecionar} aoTrocar={setEscolhendo} disabled={enviando}/>
        {servico && <div hidden={escolhendo} className="space-y-5">
          {essenciais && essenciais.campos.length > 0 && <CamposServico erros={revisar ? erros : {}} servico={essenciais} respostas={atuais} alterar={responder} disabled={enviando}/>}
          {servico.campos.some(c => c.id === "usuario_afetado") && perfil.email && <button type="button" onClick={() => responder("usuario_afetado", perfil.email)} className="min-h-11 text-sm font-semibold text-blue-300 underline underline-offset-4">Usar meu e-mail como usuário afetado</button>}
          {!outro && <label className="block text-sm font-semibold text-slate-200">{exigeDescricao ? "Descreva o pedido" : "Observações (opcional)"}{exigeDescricao && <span className="text-blue-300"> *</span>}
            <p className="mb-2 mt-1 text-xs font-normal leading-relaxed text-slate-400">{exigeDescricao ? "Complete o roteiro ou escreva com suas palavras." : "Acrescente só o que ainda não foi informado. Pode deixar como está."}</p>
            <textarea data-pedido="descricao" aria-invalid={revisar && !!erros.descricao} ref={observacoesRef} aria-label="Observações do pedido" className={`${input} resize-y font-normal leading-relaxed`} value={form.descricao} onChange={e => alterar("descricao", e.target.value)} required={exigeDescricao} maxLength={30000} rows={exigeDescricao ? 4 : 3} placeholder={exigeDescricao ? "Descreva o que aconteceu e o que precisa." : "Inclua apenas informações adicionais, se necessário."}/>
            {revisar && erros.descricao && <span className="mt-2 block text-sm text-rose-300">{erros.descricao}</span>}
          </label>}
          {!outro && <details className="group rounded-2xl border border-slate-800 bg-slate-900/20 p-4" key={`extras-${versao}-${form.servico}`}>
            <summary className="min-h-7 cursor-pointer text-sm font-semibold text-slate-300">Mais detalhes (opcional){form.titulo !== servico.label ? " · título personalizado" : ""}</summary>
            <div className="mt-4 min-w-0 space-y-4">
              {complementares && complementares.campos.length > 0 && <CamposServico erros={revisar ? erros : {}} servico={complementares} respostas={atuais} alterar={responder} disabled={enviando} titulo="Informações complementares"/>}
              <TituloSugerido key={`titulo-${versao}-${form.servico}`} titulo={form.titulo} sugestao={servico.label} alterar={v => alterar("titulo", v)}/>

            </div>
          </details>}
          <AnexosChamado key={`anexos-${versao}`} arquivos={arquivos} alterar={lista => { setArquivos(lista); setFeedback(null) }} disabled={enviando}/>

        <IdentificacaoSolicitante key={`identificacao-${versao}`} origem={origem} perfil={perfil} nome={form.nome} unidade={form.unidade} alterarNome={v => alterar("nome", v)} alterarUnidade={v => alterar("unidade", v)}/>
        {servico && pendentes.length > 0 && <div className={revisar ? "rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 text-rose-100" : "rounded-2xl bg-slate-900 p-4 text-slate-200"}>
          <p aria-live="polite" className="text-sm font-semibold">{pendentes.length === 1 ? "Falta conferir 1 campo" : `Falta conferir ${pendentes.length} campos`}</p>
          <div className="mt-2 flex flex-wrap gap-2">{pendentes.map(id => <button type="button" key={id} onClick={() => { setRevisar(true); irPara(id) }} className="min-h-11 rounded-xl border border-current/20 px-3 text-left text-sm underline underline-offset-4">
            {servico.campos.find(c => c.id === id)?.label || (id === "descricao" ? "Descrição do pedido" : erros[id])}
          </button>)}</div>
        </div>}
        <div className="flex flex-col gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-slate-400">{!servico ? "Escolha uma solicitação para começar." : pendentes.length ? "Toque em um campo acima para preenchê-lo." : "Campos obrigatórios preenchidos."}</p>
          <button type="submit" disabled={enviando || !servico} aria-busy={enviando} className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-base font-bold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"><Send size={17} aria-hidden="true"/>{enviando ? "Enviando…" : "Abrir chamado"}</button>
        </div>
        </div>}
      </fieldset>
    </form>
  </main></div>
}
