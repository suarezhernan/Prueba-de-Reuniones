type EventoCalendario = {
  id: string;
  titulo: string;
  descripcion?: string | null;
  lugar?: string | null;
  inicio: string;
  fin?: string | null;
};

const DURACION_POR_DEFECTO_MS = 60 * 60 * 1000;

function finEfectivo(evento: EventoCalendario): string {
  if (evento.fin) return evento.fin;
  return new Date(new Date(evento.inicio).getTime() + DURACION_POR_DEFECTO_MS).toISOString();
}

function formatearFechaIcs(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function escaparTextoIcs(texto: string): string {
  return texto.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function buildIcs(evento: EventoCalendario): string {
  const inicio = formatearFechaIcs(evento.inicio);
  const fin = formatearFechaIcs(finEfectivo(evento));
  const ahora = formatearFechaIcs(new Date().toISOString());

  const lineas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Gestion de Visitas//ES",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${evento.id}@gestion-visitas`,
    `DTSTAMP:${ahora}`,
    `DTSTART:${inicio}`,
    `DTEND:${fin}`,
    `SUMMARY:${escaparTextoIcs(evento.titulo)}`,
  ];

  if (evento.descripcion) lineas.push(`DESCRIPTION:${escaparTextoIcs(evento.descripcion)}`);
  if (evento.lugar) lineas.push(`LOCATION:${escaparTextoIcs(evento.lugar)}`);

  lineas.push("END:VEVENT", "END:VCALENDAR");

  return lineas.join("\r\n");
}

export function buildGoogleCalendarUrl(evento: EventoCalendario): string {
  const inicio = formatearFechaIcs(evento.inicio);
  const fin = formatearFechaIcs(finEfectivo(evento));

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: evento.titulo,
    dates: `${inicio}/${fin}`,
  });

  if (evento.descripcion) params.set("details", evento.descripcion);
  if (evento.lugar) params.set("location", evento.lugar);

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
