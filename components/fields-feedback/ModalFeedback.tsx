"use client"
import { useEffect, useRef, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import styles from "./Feedbacks.module.css"
export default function ModalFeedback({ titulo, subtitulo, fechar, ocupado, tabs, children, rodape, secao }: { titulo: string; subtitulo: ReactNode; fechar: () => void; ocupado: boolean; tabs?: ReactNode; children: ReactNode; rodape: ReactNode; secao: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const corpo = useRef<HTMLDivElement>(null)
  const atual = useRef({ fechar, ocupado })
  atual.current = { fechar, ocupado }
  useEffect(() => {
    const foco = document.activeElement as HTMLElement | null, dialog = ref.current
    if (!dialog) return
    const cancelar = (e: Event) => { e.preventDefault(); if (!atual.current.ocupado) atual.current.fechar() }
    const teclado = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (!atual.current.ocupado) atual.current.fechar() } }
    dialog.addEventListener("cancel", cancelar)
    dialog.addEventListener("keydown", teclado, true)
    dialog.showModal()
    return () => { dialog.removeEventListener("cancel", cancelar); dialog.removeEventListener("keydown", teclado, true); dialog.close(); foco?.focus({ preventScroll: true }) }
  }, [])
  useEffect(() => { corpo.current?.scrollTo({ top: 0 }) }, [secao])
  return createPortal(<dialog ref={ref} className={styles.janela} aria-labelledby="feedback-modal-titulo">
    <header className={styles.modalHeader}><div className={styles.topo}><div><span className={styles.eyebrow}>SETEC · Acompanhamento Fields</span><h2 id="feedback-modal-titulo">{titulo}</h2><div className={styles.muted}>{subtitulo}</div></div><button autoFocus className={`${styles.button} ${styles.iconButton}`} aria-label="Fechar feedback" type="button" disabled={ocupado} onClick={fechar}><X size={18} /></button></div>{tabs}</header>
    <div ref={corpo} className={styles.modalBody}>{children}</div><footer className={styles.modalFooter}>{rodape}</footer>
  </dialog>, document.body)
}
