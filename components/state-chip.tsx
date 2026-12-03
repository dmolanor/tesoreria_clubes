import { cn } from "@/lib/utils"

const ESTILO: Record<string, string> = {
  activo: "bg-club-soft text-club",
  lesionado: "bg-warn-soft text-warn",
  inactivo: "bg-subtle text-ink-secondary",
  retirado: "bg-subtle text-ink-secondary",
  al_dia: "bg-club-soft text-club",
  aceptado: "bg-club-soft text-club",
  pendiente: "bg-subtle text-ink-secondary",
  mora: "bg-warn-soft text-warn",
  rechazado: "bg-warn-soft text-warn",
}

const LABEL: Record<string, string> = {
  activo: "Activo",
  lesionado: "Lesionado",
  inactivo: "Inactivo",
  retirado: "Retirado",
  al_dia: "Al día",
  aceptado: "Aceptado",
  pendiente: "En revisión",
  mora: "En mora",
  rechazado: "Rechazado",
}

/** Chip compacto de estado: explica el cambio sin leer una oración. */
export function StateChip({ estado, className }: { estado: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", ESTILO[estado] ?? "bg-subtle text-ink-secondary", className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {LABEL[estado] ?? estado}
    </span>
  )
}

/** Solo el estado nuevo: el anterior se lee en el detalle, no compite en la fila. */
export function CambioEstadoChip({ nuevo }: { anterior: string | null; nuevo: string | null }) {
  return nuevo ? <StateChip estado={nuevo} /> : null
}
