import Link from "next/link"
import { Settings } from "lucide-react"
import { pageSession } from "@/lib/auth/page"
import { cuadreParaLote, totalAceptadoMes } from "@/lib/db/tesoreria"
import { egresosMes } from "@/lib/db/egresos"
import { formatCOP, formatMes, hoyISO } from "@/lib/format"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ConciliacionForm } from "@/components/tesorero/conciliacion-form"
import { AprobarLote } from "@/components/tesorero/aprobar-lote"
import { ActivityPanel } from "@/components/activity-panel"
import { StatusDot } from "@/components/status-dot"
import { cn } from "@/lib/utils"

function mesesHasta(hoy: string, n: number): string[] {
  const [y, m] = hoy.split("-").map(Number)
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 10))
}

export default async function ConciliacionPage(props: PageProps<"/tesorero/conciliacion">) {
  const s = await pageSession("tesorero")
  const sb = s.supabase
  const meses = mesesHasta(hoyISO(), 4)
  const { mes: raw } = await props.searchParams
  const mes = typeof raw === "string" && meses.includes(raw) ? raw : meses[0]

  const [{ data: historial, error }, resumen, egresos, cuadre] = await Promise.all([
    sb.from("conciliaciones").select("*").eq("club_id", s.club_id).order("mes", { ascending: false }),
    totalAceptadoMes(sb, s.club_id, mes),
    egresosMes(sb, s.club_id, mes),
    cuadreParaLote(sb, s.club_id, mes),
  ])
  if (error) throw error
  const actual = historial?.find((c) => c.mes === mes)
  const anterior = historial?.find((c) => c.mes < mes)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink">Conciliación</h1>
          <p className="mt-0.5 text-sm text-ink-secondary">Cierre del mes contra el extracto del banco</p>
        </div>
        <Link href="/tesorero/reglas" className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-surface px-3.5 text-sm font-medium text-ink hover:bg-subtle focus-visible:ring-2 focus-visible:ring-club focus-visible:ring-offset-2 focus-visible:outline-none">
          <Settings className="size-4" /> Reglas de conciliación
        </Link>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Conciliación mensual</CardTitle>
          <div className="flex flex-wrap gap-1 pt-2">
            {meses.map((m) => (
              <Link
                key={m}
                href={`/tesorero/conciliacion?mes=${m}`}
                className={cn("rounded-md px-3 py-1.5 text-[13px] font-medium", m === mes ? "bg-ink text-paper" : "bg-muted text-muted-foreground hover:text-foreground")}
              >
                {formatMes(m)}
              </Link>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
            <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2 sm:block sm:border-0 sm:pb-0"><dt className="text-ink-secondary">Aceptado</dt><dd className="money font-semibold text-ink">{formatCOP(resumen.total)} <span className="font-normal text-ink-muted">({resumen.aceptados})</span></dd></div>
            <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2 sm:block sm:border-0 sm:pb-0"><dt className="text-ink-secondary">Sin revisar</dt><dd className={`money font-semibold ${resumen.pendientes ? "text-warn" : "text-ink"}`}>{resumen.pendientes}</dd></div>
            <div className="flex items-baseline justify-between gap-3 sm:block"><dt className="text-ink-secondary">Rechazados</dt><dd className="money font-semibold text-ink">{resumen.rechazados}</dd></div>
          </dl>
          {resumen.pendientes && !cuadre?.cuadra ? <p className="text-[13px] font-medium text-warn">Revisa los pendientes antes de cerrar el mes.</p> : null}
          {cuadre?.cuadra ? (
            <p className="rounded-md bg-club-soft px-3 py-2 text-[13px] text-ink">
              Al aprobar {cuadre.pendientes === 1 ? "el comprobante pendiente" : `los ${cuadre.pendientes} comprobantes pendientes`} ({formatCOP(cuadre.totalPendiente)}), la diferencia de <strong className="money">{formatCOP(cuadre.diferencia)}</strong> queda en $0.
            </p>
          ) : null}
          <AprobarLote key={mes} mes={mes} pendientes={cuadre?.cuadra ? cuadre.pendientes : 0} />
          <p className="text-[13px] text-muted-foreground">
            {egresos.vigentes === 0
              ? "Sin egresos registrados este mes."
              : `${egresos.vigentes} ${egresos.vigentes === 1 ? "egreso" : "egresos"} por ${formatCOP(egresos.total)}, descontados del cuadre.`}{" "}
            <Link href="/egresos" className="underline underline-offset-2 hover:text-foreground">
              Ver egresos
            </Link>
          </p>
          <ConciliacionForm
            mes={mes}
            totalAceptado={resumen.total}
            totalEgresos={egresos.total}
            saldoInicial={Number(actual?.saldo_inicial ?? anterior?.saldo_final ?? 0)}
            saldoFinal={actual ? Number(actual.saldo_final) : null}
            notas={actual?.notas ?? null}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mes</TableHead>
                <TableHead className="text-right">Saldo inicial</TableHead>
                <TableHead className="text-right">Saldo final</TableHead>
                <TableHead className="text-right">Aceptado</TableHead>
                <TableHead className="text-right">Egresos</TableHead>
                <TableHead className="text-right">Diferencia</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(historial ?? []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Aún no hay meses cerrados.
                  </TableCell>
                </TableRow>
              ) : (historial ?? []).map((c) => {
                const dif = Number(c.diferencia ?? 0)
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link href={`/tesorero/conciliacion?mes=${c.mes}`} className="hover:underline">
                        {formatMes(c.mes)}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatCOP(Number(c.saldo_inicial))}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCOP(Number(c.saldo_final))}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCOP(Number(c.total_aceptado))}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCOP(Number(c.total_egresos))}</TableCell>
                    <TableCell className={cn("text-right tabular-nums", dif !== 0 && "font-bold text-warn")}>
                      <StatusDot estado={dif === 0 ? "al_dia" : "mora"} className="mr-1.5" />
                      {formatCOP(dif)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <ActivityPanel tipos={["conciliacion_guardada", "comprobante_aceptado", "comprobante_rechazado", "egreso_registrado", "egreso_anulado"]} />
    </div>
  )
}
