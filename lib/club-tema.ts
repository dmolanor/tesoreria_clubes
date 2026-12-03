/** Paleta cerrada de acentos del club: el administrador elige una, nunca un color libre. */
export interface ColorClub {
  id: string
  nombre: string
  primary: string
  hover: string
  soft: string
}

export const PALETA_CLUB: ColorClub[] = [
  { id: "esmeralda", nombre: "Esmeralda", primary: "#059669", hover: "#047857", soft: "#ecfdf5" },
  { id: "cobalto", nombre: "Cobalto", primary: "#2563eb", hover: "#1d4ed8", soft: "#eff6ff" },
  { id: "celeste", nombre: "Celeste", primary: "#0284c7", hover: "#0369a1", soft: "#f0f9ff" },
  { id: "violeta", nombre: "Violeta", primary: "#7c3aed", hover: "#6d28d9", soft: "#f5f3ff" },
  { id: "rojo", nombre: "Rojo", primary: "#dc2626", hover: "#b91c1c", soft: "#fef2f2" },
  { id: "naranja", nombre: "Naranja", primary: "#ea580c", hover: "#c2410c", soft: "#fff7ed" },
  { id: "carbon", nombre: "Carbón", primary: "#111827", hover: "#030712", soft: "#f8fafc" },
]

export const COLOR_CLUB_DEFAULT = PALETA_CLUB[0]

export function temaClub(id: string | null | undefined): ColorClub {
  return PALETA_CLUB.find((c) => c.id === id) ?? COLOR_CLUB_DEFAULT
}

export function esColorClub(id: string): boolean {
  return PALETA_CLUB.some((c) => c.id === id)
}
