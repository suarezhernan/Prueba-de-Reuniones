import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase/client";
import { generarMinutaDesdeNotas, IaNoConfigurada } from "@/lib/gemini";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { data: minuta, error } = await supabase.from("minutas").select("*").eq("id", id).single();

  if (error || !minuta) {
    return NextResponse.json({ error: "Minuta no encontrada" }, { status: 404 });
  }

  try {
    const { resumen, acuerdos } = await generarMinutaDesdeNotas(minuta.notas_crudas);

    const { error: updateError } = await supabase
      .from("minutas")
      .update({ contenido_generado: resumen, acuerdos })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ configurada: true });
  } catch (err) {
    if (err instanceof IaNoConfigurada) {
      return NextResponse.json({ configurada: false });
    }
    return NextResponse.json({ configurada: true, error: "No se pudo generar la minuta" });
  }
}
