"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import { etiquetaIdioma } from "@/lib/idiomas";

type Visita = Tables<"visitas">;
type Participante = Tables<"participantes">;
type Mensaje = Tables<"mensajes"> & {
  traducciones: { idioma: string; texto_traducido: string }[];
};

export default function ChatPage() {
  return (
    <Suspense fallback={<main style={{ padding: "2rem" }}>Cargando...</main>}>
      <Chat />
    </Suspense>
  );
}

function Chat() {
  const { id } = useParams<{ id: string }>();

  const [visita, setVisita] = useState<Visita | null>(null);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [traduccionConfigurada, setTraduccionConfigurada] = useState<boolean | null>(null);

  const [autorId, setAutorId] = useState("");
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);

  const cargarDatos = useCallback(async () => {
    const [
      { data: visitaData, error: visitaError },
      { data: participantesData, error: participantesError },
      { data: mensajesData, error: mensajesError },
    ] = await Promise.all([
      supabase.from("visitas").select("*").eq("id", id).single(),
      supabase.from("participantes").select("*").eq("visita_id", id).order("created_at", { ascending: true }),
      supabase
        .from("mensajes")
        .select("*, mensaje_traducciones(idioma, texto_traducido)")
        .eq("visita_id", id)
        .order("created_at", { ascending: true }),
    ]);

    if (visitaError) setError(visitaError.message);
    else setVisita(visitaData);

    if (participantesError) setError(participantesError.message);
    else setParticipantes(participantesData ?? []);

    if (mensajesError) {
      setError(mensajesError.message);
    } else {
      type MensajeConTraducciones = Tables<"mensajes"> & {
        mensaje_traducciones: { idioma: string; texto_traducido: string }[];
      };
      const mensajesConTraducciones = ((mensajesData ?? []) as MensajeConTraducciones[]).map((m) => ({
        ...m,
        traducciones: m.mensaje_traducciones,
      }));
      setMensajes(mensajesConTraducciones);
    }

    setCargando(false);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    if (id) cargarDatos();
  }, [id, cargarDatos]);

  useEffect(() => {
    if (!id) return;

    const canal = supabase
      .channel(`chat-${id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "mensajes", filter: `visita_id=eq.${id}` },
        () => cargarDatos()
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "mensaje_traducciones" },
        () => cargarDatos()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [id, cargarDatos]);

  async function enviarMensaje(e: React.FormEvent) {
    e.preventDefault();
    if (!texto || !autorId) return;

    const autor = participantes.find((p) => p.id === autorId);
    if (!autor) return;

    setEnviando(true);
    setError(null);

    const { data: mensaje, error: mensajeError } = await supabase
      .from("mensajes")
      .insert({
        visita_id: id,
        autor_id: autor.id,
        idioma_original: autor.idioma,
        texto_original: texto,
      })
      .select()
      .single();

    if (mensajeError || !mensaje) {
      setError(mensajeError?.message ?? "No se pudo enviar el mensaje");
      setEnviando(false);
      return;
    }

    setTexto("");
    cargarDatos();

    try {
      const res = await fetch(`/api/mensajes/${mensaje.id}/traducir`, { method: "POST" });
      const data = await res.json();
      setTraduccionConfigurada(data.configurada ?? null);
      cargarDatos();
    } catch {
      // Si falla la traducción, el mensaje original ya quedó guardado igual.
    }

    setEnviando(false);
  }

  function nombreAutor(mensaje: Mensaje): string {
    return participantes.find((p) => p.id === mensaje.autor_id)?.nombre ?? "—";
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
      <h1>Chat</h1>

      {traduccionConfigurada === false && (
        <p className="card" style={{ fontSize: "0.9rem", opacity: 0.85 }}>
          La traducción automática (Gemini) todavía no está configurada: los mensajes se guardan igual,
          en su idioma original. En cuanto se cargue la clave, las traducciones van a empezar a aparecer solas.
        </p>
      )}

      {participantes.length === 0 ? (
        <p style={{ marginTop: "1rem" }}>
          Todavía no hay participantes. <Link href={`/visitas/${id}`}>Agregá alguno primero</Link>.
        </p>
      ) : (
        <>
          <ul style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}>
            {mensajes.length === 0 && <p>Todavía no hay mensajes.</p>}
            {mensajes.map((m) => (
              <li key={m.id} className="card">
                <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>
                  <strong>{nombreAutor(m)}</strong> · {etiquetaIdioma(m.idioma_original)} ·{" "}
                  {new Date(m.created_at).toLocaleTimeString("es-AR", { timeStyle: "short" })}
                </div>
                <p>{m.texto_original}</p>
                {m.traducciones.map((t) => (
                  <p key={t.idioma} style={{ opacity: 0.75, fontSize: "0.9rem" }}>
                    [{etiquetaIdioma(t.idioma)}] {t.texto_traducido}
                  </p>
                ))}
              </li>
            ))}
          </ul>

          <form
            onSubmit={enviarMensaje}
            className="card"
            style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}
          >
            <div className="field">
              <label htmlFor="autor">Quién escribe</label>
              <select id="autor" value={autorId} onChange={(e) => setAutorId(e.target.value)} required>
                <option value="" disabled>
                  Elegir participante
                </option>
                {participantes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} ({etiquetaIdioma(p.idioma)})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="texto">Mensaje</label>
              <textarea
                id="texto"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={2}
                required
              />
            </div>

            {error && <p className="error">{error}</p>}

            <button type="submit" disabled={enviando}>
              {enviando ? "Enviando..." : "Enviar"}
            </button>
          </form>
        </>
      )}
    </main>
  );
}
