"use client"

import { useState } from "react"
import { Check, Copy, MessageCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

/** Mensaje listo para enviar, editable antes de copiarlo o abrirlo en WhatsApp. No se envía solo: el tesorero lo pega donde corresponda. */
export function MensajeEditable({ texto: inicial, etiqueta }: { texto: string; etiqueta: string }) {
  const [texto, setTexto] = useState(inicial)
  const [copiado, setCopiado] = useState(false)
  const lineas = Math.min(10, Math.max(2, texto.split("\n").length))

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      toast.success("Mensaje copiado")
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      toast.error("No se pudo copiar. Selecciona el texto y cópialo a mano.")
    }
  }

  return (
    <div className="space-y-2">
      <Textarea aria-label={etiqueta} value={texto} onChange={(e) => setTexto(e.target.value)} rows={lineas} className="bg-subtle/60 text-[13px] leading-relaxed" />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copiar}>
          {copiado ? <Check /> : <Copy />} {copiado ? "Copiado" : "Copiar mensaje"}
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle /> Abrir en WhatsApp
          </a>
        </Button>
      </div>
    </div>
  )
}
