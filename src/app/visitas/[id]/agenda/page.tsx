"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import { buildGoogleCalendarUrl } from "@/lib/ics";

type Visita = Tables<"visitas">;
type Participante = Tables<"participantes">;
type Evento = Tables<"eventos"> & { asistentes: string[] };

export default function AgendaPage() {
  return (
    <Suspense fallback={<main style={{ padding: "2rem" }}>Cargando...</main>}>
      <Agenda />
    </Suspense>
  );
}

function Agenda() {
  const { id } = useParams<{ id: string }>();

  const [visita, setVisita] = useState<Visita | null>(null);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [lugar, setLugar] = useState("");
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [asistentesSeleccionados, setAsistentesSeleccionados] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setCargando(true);

    const [
      { data: visitaData, error: visitaError },
      { data: participantesData, error: participantesError },
      { data: eventosData, error: eventosError },
    ] = await Promise.all([
      supabase.from("visitas").select("*").eq("id", id).single(),
      supabase.from("participantes").select("*").eq("visita_id", id).order("created_at", { ascending: true }),
      supabase
        .from("eventos")
        .select("*, evento_asistentes(participante_id)")
        .eq("visita_id", id)
        .order("inicio", { ascending: true }),
    ]);

    if (visitaError) setError(visitaError.message);
    else setVisita(visitaData);

    if (participantesError) setError(participantesError.message);
    else setParticipantes(participantesData ?? []);

    if (eventosError) {
      setError(eventosError.message);
    } else {
      type EventoConAsistentes = Tables<"eventos"> & {
        evento_asistentes: { participante_id: string }[];
      };
      const eventosConAsistentes = ((eventosData ?? []) as EventoConAsistentes[]).map((ev) => ({
        ...ev,
        asistentes: ev.evento_asistentes.map((a) => a.participante_id),
      }));
      setEventos(eventosConAsistentes);
    }

    setCargando(false);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    if (id) cargarDatos();
  }, [id, cargarDatos]);

  function toggleAsistente(participanteId: string) {
    setAsistentesSeleccionados((actual) =>
      actual.includes(participanteId)
        ? actual.filter((pid) => pid !== participanteId)
        : [...actual, participanteId]
    );
  }

  async function crearEvento(e: React.FormEvent) {
    e.preventDefault();
    if (!titulo || !inicio) return;

    setGuardando(true);
    setError(null);

    const { data: evento, error: eventoError } = await supabase
      .from("eventos")
      .insert({
        visita_id: id,
        titulo,
        descripcion: descripcion || null,
        lugar: lugar || null,
        inicio: new Date(inicio).toISOString(),
        fin: fin ? new Date(fin).toISOString() : null,
      })
      .select()
      .single();

    if (eventoError || !evento) {
      setError(eventoError?.message ?? "No se pudo crear el evento");
      setGuardando(false);
      return;
    }

    if (asistentesSeleccionados.length > 0) {
      const { error: asistentesError } = await supabase.from("evento_asistentes").insert(
        asistentesSeleccionados.map((participanteId) => ({
          evento_id: evento.id,
          participante_id: participanteId,
        }))
      );
      if (asistentesError) setError(asistentesError.message);
    }

    setGuardando(false);
    setTitulo("");
    setDescripcion("");
    setLugar("");
    setInicio("");
    setFin("");
    setAsistentesSeleccionados([]);
    cargarDatos();
  }

  function nombreParticipante(participanteId: string): string {
    return participantes.find((p) => p.id === participanteId)?.nombre ?? "—";
  }

  if (cargando) {
    return (
      <main style={{ padding: "2rem" }}>
        <p>Cargando...</p>
      </main>
    );
  }

  if (!visita) {
    return (
      <main style={{ padding: "2rem" }}>
        <p className="error">No se encontró la visita.</p>
        <Link href="/visitas">← Volver a visitas</Link>
      </main>
    );
  }

  return (
    <main style={{ padding: "2rem", maxWidth: 720, margin: "0 auto" }}>
      <p>
        <Link href={`/visitas/${id}`}>← {visita.nombre}</Link>
      </p>
      <h1>Agenda</h1>

      <form
        onSubmit={crearEvento}
        className="card"
        style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem" }}
      >
        <h2 style={{ fontSize: "1.1rem" }}>Nueva actividad</h2>

        <div className="field">
          <label htmlFor="titulo">Título</label>
          <input
            id="titulo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Recorrida por planta"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="descripcion">Descripción (opcional)</label>
          <textarea
            id="descripcion"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            rows={2}
          />
        </div>

        <div className="field">
          <label htmlFor="lugar">Lugar (opcional)</label>
          <input id="lugar" value={lugar} onChange={(e) => setLugar(e.target.value)} />
        </div>

        <div className="fila">
          <div className="field">
            <label htmlFor="inicio">Inicio</label>
            <input
              id="inicio"
              type="datetime-local"
              value={inicio}
              onChange={(e) => setInicio(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="fin">Fin (opcional)</label>
            <input id="fin" type="datetime-local" value={fin} onChange={(e) => setFin(e.target.value)} />
          </div>
        </div>

        {participantes.length > 0 && (
          <div className="field">
            <label>Asistentes</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {participantes.map((p) => (
                <label
                  key={p.id}
                  style={{ display: "flex", alignItems: "center", gap: "0.3rem", width: "auto" }}
                >
                  <input
                    type="checkbox"
                    style={{ width: "auto" }}
                    checked={asistentesSeleccionados.includes(p.id)}
                    onChange={() => toggleAsistente(p.id)}
                  />
                  {p.nombre}
                </label>
              ))}
            </div>
          </div>
        )}

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Agregar a la agenda"}
        </button>
      </form>

      <h2 style={{ fontSize: "1.1rem", marginTop: "2rem" }}>Actividades</h2>

      {eventos.length === 0 && <p style={{ marginTop: "1rem" }}>Todavía no hay actividades cargadas.</p>}

      <ul style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}>
        {eventos.map((ev) => (
          <li key={ev.id} className="card">
            <strong>{ev.titulo}</strong>
            <div style={{ fontSize: "0.9rem", opacity: 0.85 }}>
              {new Date(ev.inicio).toLocaleString("es-AR", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
              {ev.fin &&
                ` – ${new Date(ev.fin).toLocaleString("es-AR", { timeStyle: "short" })}`}
              {ev.lugar ? ` · ${ev.lugar}` : ""}
            </div>
            {ev.descripcion && <p style={{ marginTop: "0.25rem" }}>{ev.descripcion}</p>}
            {ev.asistentes.length > 0 && (
              <p style={{ fontSize: "0.85rem", opacity: 0.8, marginTop: "0.25rem" }}>
                Asistentes: {ev.asistentes.map(nombreParticipante).join(", ")}
              </p>
            )}
            <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.5rem" }}>
              <a href={`/api/eventos/${ev.id}/ics`}>Descargar .ics</a>
              <a href={buildGoogleCalendarUrl(ev)} target="_blank" rel="noreferrer">
                Agregar a Google Calendar
              </a>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
