/** Carga visible al navegar: el contenido anterior no se queda congelado mientras el servidor responde. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="animate-pulse space-y-6">
      <div className="space-y-2">
        <div className="h-6 w-44 rounded-md bg-muted" />
        <div className="h-4 w-64 rounded-md bg-muted" />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-3">
          <div className="h-4 w-36 rounded-md bg-muted" />
          <div className="h-9 w-56 rounded-md bg-muted" />
          <div className="h-2 w-72 rounded-sm bg-muted" />
        </div>
        <div className="space-y-4 lg:col-span-2">
          <div className="h-10 rounded-md bg-muted" />
          <div className="h-10 rounded-md bg-muted" />
        </div>
      </div>
      <div className="space-y-3 border-t border-border pt-5">
        <div className="h-4 w-40 rounded-md bg-muted" />
        <div className="h-11 rounded-md bg-muted" />
        <div className="h-11 rounded-md bg-muted" />
        <div className="h-11 rounded-md bg-muted" />
      </div>
    </div>
  )
}
