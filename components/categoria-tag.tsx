import { cn } from "@/lib/utils"

/** Etiqueta neutra de categoría: fondo sutil y radio contenido, sin color, para no competir con los chips de estado. */
export function CategoriaTag({ categoria, className }: { categoria: string | null | undefined; className?: string }) {
  if (!categoria) return null
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-md bg-subtle px-1.5 py-0.5 text-xs font-medium text-ink-secondary", className)}>
      {categoria}
    </span>
  )
}
