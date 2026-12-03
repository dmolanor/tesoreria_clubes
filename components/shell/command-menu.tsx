"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import { Search } from "lucide-react"
import { buscarRapido, type ResultadoBusqueda } from "@/app/actions/busqueda"
import { cn } from "@/lib/utils"

/** Cmd+K: salta a cualquier jugador o evento de cobro. */
export function CommandMenu() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [res, setRes] = useState<ResultadoBusqueda>({ jugadores: [], eventos: [] })
  const router = useRouter()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const onQuery = useCallback((v: string) => {
    setQuery(v)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => buscarRapido(v).then(setRes).catch(() => setRes({ jugadores: [], eventos: [] })), 180)
  }, [])

  const go = (href: string) => {
    setOpen(false)
    setQuery("")
    router.push(href)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 w-full items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm text-ink-muted transition-colors hover:border-ink-muted focus-visible:ring-2 focus-visible:ring-club focus-visible:outline-none"
      >
        <Search className="size-4 shrink-0" strokeWidth={1.75} />
        <span className="flex-1 text-left">Buscar jugador o cobro…</span>
        <kbd className="money rounded border border-border bg-subtle px-1.5 py-0.5 text-[11px] text-ink-secondary">⌘K</kbd>
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 px-4 pt-[12vh]" onClick={() => setOpen(false)}>
          <Command
            label="Buscar"
            className="w-full max-w-lg overflow-hidden rounded-lg bg-surface shadow-[0_4px_12px_rgba(15,23,42,0.08)]"
            onClick={(e) => e.stopPropagation()}
            shouldFilter={false}
          >
            <Command.Input autoFocus value={query} onValueChange={onQuery} placeholder="Buscar jugador o evento de cobro…" className="h-12 w-full border-b border-border px-4 text-sm outline-none placeholder:text-ink-muted" />
            <Command.List className="max-h-80 overflow-y-auto p-2">
              <Command.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">{query.trim().length < 2 ? "Escribe al menos 2 letras." : "Sin resultados."}</Command.Empty>
              {res.jugadores.length ? (
                <Command.Group heading="Jugadores" className="[&_[cmdk-group-heading]]:label-caps [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5">
                  {res.jugadores.map((j) => (
                    <Command.Item key={j.id} value={`jugador-${j.id}`} onSelect={() => go(`/jugadores/${j.id}`)} className={cn("flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm aria-selected:bg-subtle")}>
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-club-soft text-xs font-semibold text-club">{j.nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join("")}</span>
                      <span className="font-medium">{j.nombre}</span>
                      {j.categoria ? <span className="text-ink-muted">{j.categoria}</span> : null}
                    </Command.Item>
                  ))}
                </Command.Group>
              ) : null}
              {res.eventos.length ? (
                <Command.Group heading="Eventos de cobro" className="[&_[cmdk-group-heading]]:label-caps [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5">
                  {res.eventos.map((e) => (
                    <Command.Item key={e.id} value={`evento-${e.id}`} onSelect={() => go(`/eventos/${e.id}`)} className="cursor-pointer rounded-md px-3 py-2 text-sm aria-selected:bg-subtle">
                      {e.nombre}
                    </Command.Item>
                  ))}
                </Command.Group>
              ) : null}
            </Command.List>
          </Command>
        </div>
      ) : null}
    </>
  )
}
