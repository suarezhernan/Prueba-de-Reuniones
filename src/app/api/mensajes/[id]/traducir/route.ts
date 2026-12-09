import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase/client";
import { traducirTexto, TraduccionNoConfigurada } from "@/lib/gemini";
import { etiquetaIdioma } from "@/lib/idiomas";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { data: mensaje, error: mensajeError } = await supabase
    .from("mensajes")
    .select("*")
    .eq("id", id)
    .single();

  if (mensajeError || !mensaje) {
    return NextResponse.json({ error: "Mensaje no encontrado" }, { status: 404 });
  }

  const { data: participantes, error: participantesError } = await supabase
    .from("participantes")
    .select("idioma")
    .eq("visita_id", mensaje.visita_id);

  if (participantesError) {
    return NextResponse.json({ error: participantesError.message }, { status: 500 });
  }

  const idiomasDestino = Array.from(
    new Set((participantes ?? []).map((p) => p.idioma).filter((idioma) => idioma !== mensaje.idioma_original))
  );

  const { data: existentes } = await supabase
    .from("mensaje_traducciones")
    .select("idioma")
    .eq("mensaje_id", id);

  const yaTraducidos = new Set((existentes ?? []).map((t) => t.idioma));
  const pendientes = idiomasDestino.filter((idioma) => !yaTraducidos.has(idioma));

  let realizadas = 0;

  for (const idioma of pendientes) {
    try {
      const texto = await traducirTexto(mensaje.texto_original, etiquetaIdioma(idioma));
      const { error } = await supabase
        .from("mensaje_traducciones")
        .insert({ mensaje_id: id, idioma, texto_traducido: texto });
      if (!error) realizadas += 1;
    } catch (err) {
      if (err instanceof TraduccionNoConfigurada) {
        return NextResponse.json({ configurada: false, realizadas, pendientes: pendientes.length });
      }
      // Si falla la traducción de un idioma puntual, seguimos con los demás.
    }
  }

  return NextResponse.json({ configurada: true, realizadas, pendientes: pendientes.length });
}
