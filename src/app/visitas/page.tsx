"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/types";

type Visita = Tables<"visitas">;

export default function VisitasPage() {
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nombre, setNombre] = useState("");
  const [empresas, setEmpresas] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cargarVisitas = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from("visitas")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setVisitas(data ?? []);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos al montar
    cargarVisitas();
  }, [cargarVisitas]);

  async function crearVisita(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre || !fechaInicio || !fechaFin) return;

    setGuardando(true);
    setError(null);

    const { error } = await supabase.from("visitas").insert({
      nombre,
      empresas: empresas || null,
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
    });

    setGuardando(false);

    if (error) {
      setError(error.message);
      return;
    }

    setNombre("");
    setEmpresas("");
    setFechaInicio("");
    setFechaFin("");
    cargarVisitas();
  }

  return (
    <main style={{ padding: "2rem", maxWidth: 720, margin: "0 auto" }}>
      <p>
        <Link href="/">← Inicio</Link>
      </p>
      <h1>Visitas</h1>

      <form
        onSubmit={crearVisita}
        className="card"
        style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem" }}
      >
        <h2 style={{ fontSize: "1.1rem" }}>Nueva visita</h2>

        <div className="field">
          <label htmlFor="nombre">Nombre de la visita</label>
          <input
            id="nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej: Proveedores China - Diciembre 2026"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="empresas">Empresa(s) (opcional)</label>
          <input
            id="empresas"
            value={empresas}
            onChange={(e) => setEmpresas(e.target.value)}
            placeholder="Ej: Acme Co., Proveedor XYZ"
          />
        </div>

        <div style={{ display: "flex", gap: "0.75rem" }}>
          <div className="field" style={{ flex: 1 }}>
            <label htmlFor="inicio">Fecha de inicio</label>
            <input
              id="inicio"
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              required
            />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label htmlFor="fin">Fecha de fin</label>
            <input
              id="fin"
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              required
            />
          </div>
        </div>

        {error && <p className="error">{error}</p>}

        <button type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Crear visita"}
        </button>
      </form>

      <h2 style={{ fontSize: "1.1rem", marginTop: "2rem" }}>Visitas registradas</h2>

      {cargando && <p>Cargando...</p>}
      {!cargando && visitas.length === 0 && <p>Todavía no hay visitas creadas.</p>}

      <ul style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1rem" }}>
        {visitas.map((visita) => (
          <li key={visita.id} className="card">
            <Link href={`/visitas/${visita.id}`}>
              <strong>{visita.nombre}</strong>
              <div style={{ fontSize: "0.9rem", opacity: 0.8 }}>
                {visita.empresas ? `${visita.empresas} · ` : ""}
                {visita.fecha_inicio} a {visita.fecha_fin} ·{" "}
                {visita.estado === "abierta" ? "Abierta" : "Cerrada"}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
