import { redirect } from "next/navigation"

// Mora dejó de ser una pantalla propia: es el filtro "En mora" de Jugadores,
// donde el vencido conserva monto, días de atraso y cobros vencidos.
export default function MoraPage() {
  redirect("/jugadores?cuenta=mora")
}
