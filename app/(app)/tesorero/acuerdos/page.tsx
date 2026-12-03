import { pageSession } from "@/lib/auth/page"
import { acuerdosDelClub } from "@/lib/db/acuerdos"
import { opcionesJugadores } from "@/lib/db/admin"
import { pendientesPorMiembro } from "@/lib/db/tesoreria"
import { urlsFirmadas } from "@/lib/db/cuenta"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AcuerdoItem } from "@/components/tesorero/acuerdo-item"
import { NuevoAcuerdo, type JugadorDeuda } from "@/components/tesorero/nuevo-acuerdo"
import { ActivityPanel } from "@/components/activity-panel"
import { formatCOP, formatFecha } from "@/lib/format"

export default async function AcuerdosPage() {
  const s = await pageSession("tesorero")
  const sb = s.supabase
  const [acuerdos, jugadores] = await Promise.all([acuerdosDelClub(sb, s.club_id), opcionesJugadores(sb, s.club_id)])
  const pendientes = await pendientesPorMiembro(sb, jugadores.map((j) => j.id))
  const conDeudas: JugadorDeuda[] = jugadores.flatMap((j) => {
    const obligaciones = (pendientes.get(j.id) ?? []).map((p) => ({
      id: p.obligacion_id,
      evento: p.evento,
      saldo: p.saldo_pendiente,
      fecha_limite: p.fecha_limite,
    }))
    return obligaciones.length ? [{ id: j.id, nombre: j.nombre, obligaciones }] : []
  })
  const activos = acuerdos.filter((a) => a.estado === "activo")
  const cancelados = acuerdos.filter((a) => a.estado !== "activo")
  const urls = await urlsFirmadas(sb, activos.map((a) => a.evidencia_path))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Acuerdos de pago</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">{activos.length} {activos.length === 1 ? "acuerdo activo" : "acuerdos activos"}</p>
        </div>
        <NuevoAcuerdo jugadores={conDeudas} />
      </div>

      {activos.length === 0 ? (
        <Card>
          <CardContent>
            <p className="text-muted-foreground">Sin acuerdos activos. Registra el primero con “Nuevo acuerdo”.</p>
          </CardContent>
        </Card>
      ) : (
        activos.map((a) => <AcuerdoItem key={a.id} acuerdo={a} evidenciaUrl={urls.get(a.evidencia_path)} />)
      )}

      {cancelados.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Cancelados ({cancelados.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {cancelados.map((a) => (
                <li key={a.id} className="flex items-baseline gap-3 py-2 text-[14px]">
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{a.miembro} <span className="font-normal text-ink-muted">{a.evento}</span></span>
                  <span className="money shrink-0 text-xs text-ink-muted">{formatFecha(a.created_at, true)}</span>
                  <span className="money shrink-0 font-semibold text-ink">{formatCOP(a.cuotas.reduce((s, c) => s + c.monto, 0))}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <ActivityPanel tipos={["acuerdo_pago_cambiado"]} />
    </div>
  )
}
