"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import type { AcuerdoMinuta } from "@/lib/gemini";

type Visita = Tables<"visitas">;
type Evento = Tables<"eventos">;
type Minuta = Tables<"minutas">;

export default function MinutasPage() {
  return (
    <Suspense fallback={<main style={{ padding: "2rem" }}>Cargando...</main>}>
      <Minutas />
    </Suspense>
  );
}

function Minutas() {
  const { id } = useParams<{ id: string }>();

  const [visita, setVisita] = useState<Visita | null>(null);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [minutas, setMinutas] = useState<Minuta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [iaConfigurada, setIaConfigurada] = useState<boolean | null>(null);

  const [eventoId, setEventoId] = useState("");
  const [notas, setNotas] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargarDatos = useCallback(async () => {
    const [
      { data: visitaData, error: visitaError },
      { data: eventosData, error: eventosError },
      { data: minutasData, error: minutasError },
    ] = await Promise.all([
      supabase.from("visitas").select("*").eq("id", id).single(),
      supabase.from("eventos").select("*").eq("visita_id", id).order("inicio", { ascending: true }),
      supabase.from("minutas").select("*").eq("visita_id", id).order("created_at", { ascending: false }),
    ]);

    if (visitaError) setError(visitaError.message);
    else setVisita(visitaData);

    if (eventosError) setError(eventosError.message);
    else setEventos(eventosData ?? []);

    if (minutasError) setError(minutasError.message);
    else setMinutas(minutasData ?? []);

    setCargando(false);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    if (id) cargarDatos();
  }, [id, cargarDatos]);

  function tituloEvento(eventoId: string | null): string | null {
    if (!eventoId) return null;
    return eventos.find((e) => e.id === eventoId)?.titulo ?? null;
  }

  async function guardarMinuta(e: React.FormEvent) {
    e.preventDefault();
    if (!notas) return;

    setGuardando(true);
    setError(null);

    const { data: minuta, error: minutaError } = await supabase
      .from("minutas")
      .insert({
        visita_id: id,
        evento_id: eventoId || null,
        notas_crudas: notas,
      })
      .select()
      .single();

    if (minutaError || !minuta) {
      setError(minutaError?.message ?? "No se pudo guardar la minuta");
      setGuardando(false);
      return;
    }

    setNotas("");
    setEventoId("");
    cargarDatos();

    try {
      const res = await fetch(`/api/minutas/${minuta.id}/generar`, { method: "POST" });
      const data = await res.json();
      setIaConfigurada(data.configurada ?? null);
      cargarDatos();
    } catch {
      // La minuta ya quedó guardada con las notas crudas aunque falle la generación.
    }

    setGuardando(false);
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
      <h1>Minutas</h1>

      {iaConfigurada === false && (
        <p className="card" style={{ fontSize: "0.9rem", opacity: 0.85 }}>
          La redacción automática con IA (Gemini) todavía no está configurada: las notas se guardan
          igual, tal cual se escriben. En cuanto se cargue la clave, se van a poder regenerar.
        </p>
      )}

      <form
        onSubmit={guardarMinuta}
        className="card"
        style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem" }}
      >
        <h2 style={{ fontSize: "1.1rem" }}>Nueva minuta</h2>

        {eventos.length > 0 && (
          <div className="field">
            <label htmlFor="evento">Actividad relacionada (opcional)</label>
            <select id="evento" value={eventoId} onChange={(e) => setEventoId(e.target.value)}>
              <option value="">— Sin asociar —</option>
              {eventos.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.titulo}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="field">
          <label htmlFor="notas">Notas sueltas de la reunión</label>
          <textarea
            id="notas"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={5}
            placeholder="Ej: vimos la línea 2, piden muestra de 500 unidades antes del 20/12, responsable Juan..."
            required
          />
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar minuta"}
        </button>
      </form>

      <h2 style={{ fontSize: "1.1rem", marginTop: "2rem" }}>Minutas guardadas</h2>

      {minutas.length === 0 && <p style={{ marginTop: "1rem" }}>Todavía no hay minutas.</p>}

      <ul style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem" }}>
        {minutas.map((m) => {
          const acuerdos = (m.acuerdos as AcuerdoMinuta[] | null) ?? [];
          const titulo = tituloEvento(m.evento_id);

          return (
            <li key={m.id} className="card">
              <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>
                {titulo ? `${titulo} · ` : ""}
                {new Date(m.created_at).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" })}
              </div>

              {m.contenido_generado ? (
                <p style={{ marginTop: "0.25rem" }}>{m.contenido_generado}</p>
              ) : (
                <p style={{ marginTop: "0.25rem", opacity: 0.75 }}>
                  <em>Notas sin redactar todavía:</em> {m.notas_crudas}
                </p>
              )}

              {acuerdos.length > 0 && (
                <ul style={{ marginTop: "0.5rem", paddingLeft: "1.1rem" }}>
                  {acuerdos.map((a, i) => (
                    <li key={i} style={{ fontSize: "0.9rem" }}>
                      <strong>{a.tema}:</strong> {a.acuerdo}
                      {a.responsable ? ` · Responsable: ${a.responsable}` : ""}
                      {a.fecha_limite ? ` · Fecha límite: ${a.fecha_limite}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
