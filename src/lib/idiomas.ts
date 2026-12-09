export const IDIOMAS = [
  { codigo: "es", etiqueta: "Español" },
  { codigo: "en", etiqueta: "Inglés" },
  { codigo: "zh", etiqueta: "Chino" },
  { codigo: "pt", etiqueta: "Portugués" },
  { codigo: "fr", etiqueta: "Francés" },
  { codigo: "de", etiqueta: "Alemán" },
  { codigo: "ja", etiqueta: "Japonés" },
  { codigo: "ko", etiqueta: "Coreano" },
] as const;

export function etiquetaIdioma(codigo: string): string {
  return IDIOMAS.find((i) => i.codigo === codigo)?.etiqueta ?? codigo;
}
