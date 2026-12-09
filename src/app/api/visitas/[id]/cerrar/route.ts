import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase/client";
import { generarResumenFinal, IaNoConfigurada } from "@/lib/gemini";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [
    { data: visita, error: visitaError },
    { data: eventos },
    { data: minutas },
    { data: tareas },
  ] = await Promise.all([
    supabase.from("visitas").select("*").eq("id", id).single(),
    supabase.from("eventos").select("*").eq("visita_id", id).order("inicio", { ascending: true }),
    supabase.from("minutas").select("*").eq("visita_id", id).order("created_at", { ascending: true }),
    supabase.from("tareas").select("*").eq("visita_id", id).order("created_at", { ascending: true }),
  ]);

  if (visitaError || !visita) {
    return NextResponse.json({ error: "Visita no encontrada" }, { status: 404 });
  }

  const contexto = [
    `Visita: ${visita.nombre} (${visita.fecha_inicio} a ${visita.fecha_fin})${visita.empresas ? ` · ${visita.empresas}` : ""}`,
    "",
    "Agenda:",
    ...(eventos ?? []).map((e) => `- ${e.titulo}${e.lugar ? ` (${e.lugar})` : ""}`),
    "",
    "Minutas:",
    ...(minutas ?? []).map((m) => `- ${m.contenido_generado ?? m.notas_crudas}`),
    "",
    "Tareas:",
    ...(tareas ?? []).map(
      (t) => `- [${t.estado}] ${t.titulo}${t.fecha_limite ? ` (vence ${t.fecha_limite})` : ""}`
    ),
  ].join("\n");

  try {
    const resumen = await generarResumenFinal(contexto);

    const { error: updateError } = await supabase
      .from("visitas")
      .update({ estado: "cerrada", resumen_final: resumen })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ configurada: true });
  } catch (err) {
    const { error: updateError } = await supabase.from("visitas").update({ estado: "cerrada" }).eq("id", id);
    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    if (err instanceof IaNoConfigurada) {
      return NextResponse.json({ configurada: false });
    }
    return NextResponse.json({ configurada: true, error: "No se pudo generar el resumen" });
  }
}
