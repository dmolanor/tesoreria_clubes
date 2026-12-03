import { cn } from "@/lib/utils"

export function iniciales(nombre: string): string {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("")
}

/** Avatar con iniciales: ancla visual izquierda de toda fila de jugador. */
export function JugadorAvatar({ nombre, className }: { nombre: string; className?: string }) {
  return (
    <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-md bg-club-soft text-xs font-semibold text-club", className)}>
      {iniciales(nombre)}
    </span>
  )
}
