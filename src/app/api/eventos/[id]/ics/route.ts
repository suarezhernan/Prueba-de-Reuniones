import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase/client";
import { buildIcs } from "@/lib/ics";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const { data: evento, error } = await supabase
    .from("eventos")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !evento) {
    return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
  }

  const ics = buildIcs(evento);

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${evento.titulo.replace(/[^a-z0-9]+/gi, "-")}.ics"`,
    },
  });
}
