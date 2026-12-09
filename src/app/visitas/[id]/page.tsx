"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";
import { IDIOMAS, etiquetaIdioma } from "@/lib/idiomas";

type Visita = Tables<"visitas">;
type Participante = Tables<"participantes">;

export default function VisitaDetallePage() {
  return (
    <Suspense fallback={<main style={{ padding: "2rem" }}>Cargando...</main>}>
      <VisitaDetalle />
    </Suspense>
  );
}

function VisitaDetalle() {
  const { id } = useParams<{ id: string }>();

  const [visita, setVisita] = useState<Visita | null>(null);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState<"interno" | "proveedor">("proveedor");
  const [empresa, setEmpresa] = useState("");
  const [idioma, setIdioma] = useState("es");
  const [telefono, setTelefono] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargarDatos = useCallback(async () => {
    setCargando(true);

    const [{ data: visitaData, error: visitaError }, { data: participantesData, error: participantesError }] =
      await Promise.all([
        supabase.from("visitas").select("*").eq("id", id).single(),
        supabase
          .from("participantes")
          .select("*")
          .eq("visita_id", id)
          .order("created_at", { ascending: true }),
      ]);

    if (visitaError) setError(visitaError.message);
    else setVisita(visitaData);

    if (participantesError) setError(participantesError.message);
    else setParticipantes(participantesData ?? []);

    setCargando(false);
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    if (id) cargarDatos();
  }, [id, cargarDatos]);

  async function agregarParticipante(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre) return;

    setGuardando(true);
    setError(null);

    const { error } = await supabase.from("participantes").insert({
      visita_id: id,
      nombre,
      tipo,
      empresa: empresa || null,
      idioma,
      telefono: telefono || null,
    });

    setGuardando(false);

    if (error) {
      setError(error.message);
      return;
    }

    setNombre("");
    setEmpresa("");
    setTelefono("");
    cargarDatos();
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
        <Link href="/visitas">← Visitas</Link>
      </p>
      <h1>{visita.nombre}</h1>
      <p style={{ opacity: 0.8 }}>
        {visita.empresas ? `${visita.empresas} · ` : ""}
        {visita.fecha_inicio} a {visita.fecha_fin} ·{" "}
        {visita.estado === "abierta" ? "Abierta" : "Cerrada"}
      </p>

      <p style={{ marginTop: "0.75rem", display: "flex", gap: "1rem", flexWrap: "wrap" }}>
        <Link href={`/visitas/${id}/agenda`}>Ver agenda →</Link>
        <Link href={`/visitas/${id}/chat`}>Ir al chat →</Link>
        <Link href={`/visitas/${id}/minutas`}>Ver minutas →</Link>
        <Link href={`/visitas/${id}/tareas`}>Próximos pasos →</Link>
      </p>

      <h2 style={{ fontSize: "1.1rem", marginTop: "2rem" }}>Participantes</h2>

      <form
        onSubmit={agregarParticipante}
        className="card"
        style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "0.75rem" }}
      >
        <div className="field">
          <label htmlFor="nombre">Nombre</label>
          <input
            id="nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre y apellido"
            required
          />
        </div>

        <div className="fila">
          <div className="field">
            <label htmlFor="tipo">Tipo</label>
            <select id="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as "interno" | "proveedor")}>
              <option value="proveedor">Proveedor (visitante)</option>
              <option value="interno">Interno (equipo)</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="idioma">Idioma</label>
            <select id="idioma" value={idioma} onChange={(e) => setIdioma(e.target.value)}>
              {IDIOMAS.map((i) => (
                <option key={i.codigo} value={i.codigo}>
                  {i.etiqueta}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="empresa">Empresa (opcional)</label>
          <input id="empresa" value={empresa} onChange={(e) => setEmpresa(e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="telefono">Teléfono / WhatsApp (opcional)</label>
          <input id="telefono" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Agregar participante"}
        </button>
      </form>

      {participantes.length === 0 && <p style={{ marginTop: "1rem" }}>Todavía no hay participantes.</p>}

      <ul style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}>
        {participantes.map((p) => (
          <li key={p.id} className="card">
            <strong>{p.nombre}</strong>{" "}
            <span style={{ fontSize: "0.85rem", opacity: 0.8 }}>
              ({p.tipo === "interno" ? "Interno" : "Proveedor"} · {etiquetaIdioma(p.idioma)}
              {p.empresa ? ` · ${p.empresa}` : ""})
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
