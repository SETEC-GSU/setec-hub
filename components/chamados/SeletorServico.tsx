"use client"
import { useId, useRef, useState } from "react"
import { Search, X, KeyRound, Wifi, Network, Monitor, Globe, CalendarDays, Boxes, School, ChevronRight, ArrowLeft, CheckCircle2, Pencil, HelpCircle } from "lucide-react"
import { buscarServicos, CATEGORIAS_CHAMADOS, servicosDaOrigem, encontrarServico, type OrigemChamado, type ServicoChamado } from "@/lib/chamados/catalogo"
const input = "aria-invalid:border-rose-400 min-h-12 w-full min-w-0 rounded-xl border border-slate-700 bg-[#0B1120] px-4 py-3 text-base text-white outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
export default function SeletorServico({ origem, value, onChange, aoTrocar, disabled = false }: { origem: OrigemChamado; value: string; aoTrocar?: (ativo: boolean) => void; onChange: (id: string) => void; disabled?: boolean }) {

  const [busca, pesquisar] = useState("")
  const [grupo, filtrar] = useState("")
  const [trocando, trocar] = useState(false)
  const topo = useRef<HTMLDivElement>(null)
  const atual = encontrarServico(value, origem)
  const termo = busca.trim()
  const itens = (termo ? buscarServicos(termo, origem) : servicosDaOrigem(origem)).filter(s => s.id !== "outra")
  const opcoes = itens.filter(s => !grupo || s.categoria === grupo)
  const temas = ["Senhas e acessos", "Internet e Wi-Fi", "Rede e telefone VoIP", "Equipamentos e impressão", "Sistemas e site", "Reuniões e empréstimos", "Inventário", "Visita técnica"]
  const icones = [KeyRound, Wifi, Network, Monitor, Globe, CalendarDays, Boxes, School]
  const cores = ["text-sky-300 bg-sky-400/10","text-teal-300 bg-teal-400/10","text-indigo-300 bg-indigo-400/10","text-amber-300 bg-amber-400/10"]
  function voltar() {
    requestAnimationFrame(() => {
      topo.current?.focus({preventScroll:true})
      topo.current?.scrollIntoView({block:"start"})
    })
  }
  function escolher(id: string) {
    onChange(id); pesquisar(""); filtrar(""); trocar(false); aoTrocar?.(false); voltar()
  }
  const linha = "flex w-full items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-900/80 p-3.5 text-left text-base font-semibold text-slate-100 transition hover:border-sky-400 hover:bg-blue-950 focus-visible:outline-2 focus-visible:outline-sky-400"
  return <div ref={topo} tabIndex={-1} className="min-w-0 scroll-mt-24 space-y-4 outline-none">
    {atual && !trocando ? <>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-teal-500/30 bg-teal-400/5 p-4">
        <CheckCircle2 className="text-teal-300" aria-hidden="true"/>
        <div className="min-w-0 flex-1 basis-48"><p className="text-xs font-bold uppercase tracking-wider text-teal-300">Pedido selecionado</p>
          <p className="mt-1 font-semibold text-white">{value === "outra" ? "Outro pedido" : atual.label}</p></div>
        <button type="button" disabled={disabled} onClick={() => { trocar(true); aoTrocar?.(true); voltar() }} className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-600 px-3 text-sm font-semibold text-white"><Pencil size={15}/>Trocar</button>
      </div>
      {value !== "outra" && !atual.ajuda.startsWith("Descreva o que precisa, o resultado") && <p className="text-sm text-slate-300">{atual.ajuda}</p>}
    </> : <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-white">O que você precisa?</h2>
        {atual && <button type="button" onClick={() => escolher(value)} className="min-h-11 text-sm font-semibold text-sky-300">Manter pedido anterior</button>}
      </div>
      <div className="relative">
        <Search size={20} className="absolute left-4 top-4 text-sky-300" aria-hidden="true"/>
        <input aria-label="Buscar solicitação" disabled={disabled} className="min-h-13 w-full rounded-xl border border-slate-600 bg-slate-900 py-3 pl-12 pr-12 text-base text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none" placeholder="Buscar: senha, Wi-Fi, site…" value={busca} maxLength={160}
          onKeyDown={e => { if(e.key==="Enter") e.preventDefault() }}
          onChange={e => { pesquisar(e.target.value); filtrar("") }}/>
        {busca && <button type="button" aria-label="Limpar busca" className="absolute right-1 top-1 grid size-11 place-items-center text-slate-300" onClick={() => pesquisar("")}><X size={18}/></button>}
      </div>
      {!grupo && !termo ? <>
        <p className="text-sm text-slate-300">Ou escolha um assunto para ver as opções:</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {temas.map((nome,i) => {
            const categoria = CATEGORIAS_CHAMADOS[i], Icone = icones[i]
            if(!itens.some(s => s.categoria === categoria)) return null
            return <button type="button" key={categoria} className={linha} disabled={disabled} onClick={() => {filtrar(categoria); voltar()}}>
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${cores[i%4]}`}><Icone size={21} aria-hidden="true"/></span>
              <span className="flex-1">{nome}</span><ChevronRight size={17} className="text-slate-400"/>
            </button>
          })}
        </div>
      </> : <>
        {grupo && <button type="button" className="flex min-h-11 items-center gap-2 font-semibold text-sky-300" onClick={() => {filtrar(""); voltar()}}><ArrowLeft size={18}/>Todos os assuntos</button>}
        <p aria-live="polite" className="text-sm font-medium text-slate-300">{grupo || (opcoes.length ? "Escolha o pedido que melhor descreve sua necessidade:" : "Não encontramos essa opção. Tente outra palavra ou descreva o pedido abaixo.")}</p>
        <div className="grid gap-2">{opcoes.map(s => <button type="button" key={s.id} disabled={disabled} className={linha} onClick={() => escolher(s.id)}><span className="flex-1">{s.label}</span><ChevronRight size={18} className="text-sky-300"/></button>)}</div>
      </>}
      <button type="button" disabled={disabled} onClick={() => escolher("outra")} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-600 px-3 py-2 text-sm font-semibold text-sky-200 hover:bg-sky-400/10"><HelpCircle size={18}/>Não encontrei meu pedido</button>
    </>}
  </div>
}
export function CamposServico({ servico, respostas, alterar, disabled = false, erros = {}, titulo = "Detalhes do pedido" }: { servico: ServicoChamado; respostas: Record<string, string>; alterar: (id: string, valor: string) => void; disabled?: boolean; erros?: Record<string,string>; titulo?: string }) {
  const prefixo = useId()
  return <fieldset disabled={disabled} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
    <legend className="mb-3 text-sm font-semibold text-slate-300">{titulo}</legend>
    {servico.campos.map(c => <div key={c.id} className={`min-w-0 ${c.tipo === "textarea" || servico.campos.length === 1 || c.id === "assunto" ? "sm:col-span-2" : ""}`}><label htmlFor={`${prefixo}-${c.id}`} className="mb-2 block text-sm font-medium text-slate-200">{c.label}{!c.opcional && <span className="text-blue-300"> *</span>}{c.opcional && <span className="font-normal text-slate-400"> (opcional)</span>}</label>
      {c.tipo === "select" ? <select data-pedido={c.id} aria-invalid={!!erros[c.id]} aria-describedby={erros[c.id] ? `${prefixo}-erro-${c.id}` : undefined} id={`${prefixo}-${c.id}`} aria-label={c.label} className={input} required={!c.opcional} value={respostas[c.id] || ""} onChange={e => alterar(c.id, e.target.value)}><option value="">Selecione</option>{c.opcoes?.map(o => <option key={o}>{o}</option>)}</select>
        : c.tipo === "textarea" ? <textarea data-pedido={c.id} aria-invalid={!!erros[c.id]} aria-describedby={erros[c.id] ? `${prefixo}-erro-${c.id}` : undefined} id={`${prefixo}-${c.id}`} aria-label={c.label} className={input} rows={3} required={!c.opcional} maxLength={2000} value={respostas[c.id] || ""} onChange={e => alterar(c.id, e.target.value)}/>
        : <input data-pedido={c.id} aria-invalid={!!erros[c.id]} aria-describedby={erros[c.id] ? `${prefixo}-erro-${c.id}` : undefined} id={`${prefixo}-${c.id}`} aria-label={c.label} type={c.tipo === "date" ? "date" : c.tipo === "number" ? "number" : "text"} min={c.tipo === "number" ? 1 : undefined} max={c.tipo === "number" ? 10000 : undefined} className={input} required={!c.opcional} maxLength={2000} value={respostas[c.id] || ""} onChange={e => alterar(c.id, e.target.value)}/>}
      {erros[c.id] && <p id={`${prefixo}-erro-${c.id}`} className="mt-2 text-sm font-medium text-rose-300">{erros[c.id]}</p>}
      {c.dica && <p className="mt-2 text-xs leading-relaxed text-slate-400">{c.dica}</p>}</div>)}
  </fieldset>
}
