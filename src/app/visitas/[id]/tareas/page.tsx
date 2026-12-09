"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";

type Visita = Tables<"visitas">;
type Participante = Tables<"participantes">;
type Tarea = Tables<"tareas">;

export default function TareasPage() {
  return (
    <Suspense fallback={<main style={{ padding: "2rem" }}>Cargando...</main>}>
      <Tareas />
    </Suspense>
  );
}

function Tareas() {
  const { id } = useParams<{ id: string }>();

  const [visita, setVisita] = useState<Visita | null>(null);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [tareas, setTareas] = useState<Tarea[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [iaConfigurada, setIaConfigurada] = useState<boolean | null>(null);
  const [cerrando, setCerrando] = useState(false);

  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [responsableId, setResponsableId] = useState("");
  const [responsableTexto, setResponsableTexto] = useState("");
  const [fechaLimite, setFechaLimite] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargarDatos = useCallback(async () => {
    const [
      { data: visitaData, error: visitaError },
      { data: participantesData, error: participantesError },
      { data: tareasData, error: tareasError },
    ] = await Promise.all([
      supabase.from("visitas").select("*").eq("id", id).single(),
      supabase.from("participantes").select("*").eq("visita_id", id).order("created_at", { ascending: true }),
      supabase.from("tareas").select("*").eq("visita_id", id).order("created_at", { ascending: true }),
    ]);

    if (visitaError) setError(visitaError.message);
    else setVisita(visitaData);

    if (participantesError) setError(participantesError.message);
    else setParticipantes(participantesData ?? []);

    if (tareasError) setError(tareasError.message);
    else setTareas(tareasData ?? []);

    setCargando(false);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    if (id) cargarDatos();
  }, [id, cargarDatos]);

  function nombreResponsable(tarea: Tarea): string {
    if (tarea.responsable_id) {
      return participantes.find((p) => p.id === tarea.responsable_id)?.nombre ?? "—";
    }
    return tarea.responsable_texto ?? "Sin asignar";
  }

  async function crearTarea(e: React.FormEvent) {
    e.preventDefault();
    if (!titulo) return;

    setGuardando(true);
    setError(null);

    const { error } = await supabase.from("tareas").insert({
      visita_id: id,
      titulo,
      descripcion: descripcion || null,
      responsable_id: responsableId || null,
      responsable_texto: responsableId ? null : responsableTexto || null,
      fecha_limite: fechaLimite || null,
    });

    setGuardando(false);

    if (error) {
      setError(error.message);
      return;
    }

    setTitulo("");
    setDescripcion("");
    setResponsableId("");
    setResponsableTexto("");
    setFechaLimite("");
    cargarDatos();
  }

  async function toggleEstado(tarea: Tarea) {
    const nuevoEstado = tarea.estado === "pendiente" ? "hecha" : "pendiente";
    const { error } = await supabase.from("tareas").update({ estado: nuevoEstado }).eq("id", tarea.id);
    if (error) setError(error.message);
    else cargarDatos();
  }

  async function cerrarVisita() {
    setCerrando(true);
    setError(null);

    try {
      const res = await fetch(`/api/visitas/${id}/cerrar`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "No se pudo cerrar la visita");
      } else {
        setIaConfigurada(data.configurada ?? null);
        cargarDatos();
      }
    } catch {
      setError("No se pudo cerrar la visita");
    }

    setCerrando(false);
  }

  async function reabrirVisita() {
    const { error } = await supabase.from("visitas").update({ estado: "abierta" }).eq("id", id);
    if (error) setError(error.message);
    else cargarDatos();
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
      <h1>Próximos pasos</h1>

      <form
        onSubmit={crearTarea}
        className="card"
        style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem" }}
      >
        <h2 style={{ fontSize: "1.1rem" }}>Nueva tarea</h2>

        <div className="field">
          <label htmlFor="titulo">Qué hay que hacer</label>
          <input
            id="titulo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Enviar muestra de 500 unidades"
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

        <div className="fila">
          <div className="field">
            <label htmlFor="responsable">Responsable (si es un participante)</label>
            <select id="responsable" value={responsableId} onChange={(e) => setResponsableId(e.target.value)}>
              <option value="">— Elegir —</option>
              {participantes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="responsableTexto">O escribir un nombre</label>
            <input
              id="responsableTexto"
              value={responsableTexto}
              onChange={(e) => setResponsableTexto(e.target.value)}
              disabled={!!responsableId}
              placeholder="Ej: Administración"
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="fechaLimite">Fecha límite (opcional)</label>
          <input
            id="fechaLimite"
            type="date"
            value={fechaLimite}
            onChange={(e) => setFechaLimite(e.target.value)}
          />
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Agregar tarea"}
        </button>
      </form>

      <h2 style={{ fontSize: "1.1rem", marginTop: "2rem" }}>Tareas</h2>

      {tareas.length === 0 && <p style={{ marginTop: "1rem" }}>Todavía no hay tareas cargadas.</p>}

      <ul style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}>
        {tareas.map((t) => (
          <li
            key={t.id}
            className="card"
            style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}
          >
            <input
              type="checkbox"
              style={{ width: "auto", marginTop: "0.2rem" }}
              checked={t.estado === "hecha"}
              onChange={() => toggleEstado(t)}
            />
            <div style={{ textDecoration: t.estado === "hecha" ? "line-through" : "none", opacity: t.estado === "hecha" ? 0.6 : 1 }}>
              <strong>{t.titulo}</strong>
              {t.descripcion && <p style={{ fontSize: "0.9rem" }}>{t.descripcion}</p>}
              <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>
                Responsable: {nombreResponsable(t)}
                {t.fecha_limite ? ` · Vence: ${t.fecha_limite}` : ""}
              </div>
            </div>
          </li>
        ))}
      </ul>

      <h2 style={{ fontSize: "1.1rem", marginTop: "2rem" }}>Cierre de la visita</h2>

      {visita.estado === "abierta" ? (
        <div className="card" style={{ marginTop: "0.75rem" }}>
          <p style={{ fontSize: "0.9rem", opacity: 0.85, marginBottom: "0.75rem" }}>
            Al cerrar la visita se genera un resumen final (con IA, a partir de la agenda, las minutas
            y las tareas cargadas) con lo que se logró, lo que quedó pendiente y los próximos pasos.
          </p>
          <button onClick={cerrarVisita} disabled={cerrando}>
            {cerrando ? "Cerrando..." : "Cerrar visita y generar resumen"}
          </button>
        </div>
      ) : (
        <div className="card" style={{ marginTop: "0.75rem" }}>
          <p style={{ fontSize: "0.85rem", opacity: 0.8 }}>Visita cerrada.</p>
          {visita.resumen_final ? (
            <p style={{ marginTop: "0.5rem", whiteSpace: "pre-wrap" }}>{visita.resumen_final}</p>
          ) : (
            <p style={{ marginTop: "0.5rem", opacity: 0.75 }}>
              No se generó un resumen automático (la IA todavía no estaba configurada cuando se cerró).
            </p>
          )}
          <button className="secundario" style={{ marginTop: "0.75rem" }} onClick={reabrirVisita}>
            Reabrir visita
          </button>
        </div>
      )}

      {iaConfigurada === false && (
        <p className="card" style={{ fontSize: "0.9rem", opacity: 0.85, marginTop: "0.75rem" }}>
          La redacción automática con IA (Gemini) todavía no está configurada: la visita se cerró igual,
          sin resumen generado. En cuanto se cargue la clave, se puede reabrir y volver a cerrar para
          generarlo.
        </p>
      )}
    </main>
  );
}
