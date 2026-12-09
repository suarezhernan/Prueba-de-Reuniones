export class IaNoConfigurada extends Error {
  constructor() {
    super("GEMINI_API_KEY no configurada");
    this.name = "IaNoConfigurada";
  }
}

async function llamarGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new IaNoConfigurada();

  const modelo = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey}`;

  const respuesta = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });

  if (!respuesta.ok) {
    throw new Error(`Error de la API de Gemini (${respuesta.status})`);
  }

  const data = await respuesta.json();
  const texto: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!texto) throw new Error("Respuesta inesperada de Gemini");

  return texto.trim();
}

export async function traducirTexto(texto: string, idiomaDestinoEtiqueta: string): Promise<string> {
  const prompt =
    `Traduce el siguiente mensaje al idioma "${idiomaDestinoEtiqueta}". ` +
    `Respondé únicamente con la traducción, sin comillas ni comentarios adicionales.\n\n` +
    `Mensaje:\n${texto}`;

  return llamarGemini(prompt);
}

export type AcuerdoMinuta = {
  tema: string;
  acuerdo: string;
  responsable: string | null;
  fecha_limite: string | null;
};

export type MinutaGenerada = {
  resumen: string;
  acuerdos: AcuerdoMinuta[];
};

export async function generarMinutaDesdeNotas(notas: string): Promise<MinutaGenerada> {
  const prompt =
    `Sos un asistente que redacta minutas de reuniones de negocios a partir de notas sueltas ` +
    `tomadas por el equipo durante una visita de proveedores. Devolvé ÚNICAMENTE un JSON válido ` +
    `(sin markdown, sin comentarios, sin texto antes ni después) con esta forma exacta:\n` +
    `{"resumen": "resumen de la reunión en 2 a 4 oraciones", "acuerdos": [{"tema": "string", ` +
    `"acuerdo": "string", "responsable": "string o null", "fecha_limite": "YYYY-MM-DD o null"}]}\n\n` +
    `Si las notas no mencionan responsable o fecha límite para un acuerdo, usá null. Si no hay ` +
    `acuerdos claros, devolvé "acuerdos": [].\n\n` +
    `Notas:\n${notas}`;

  const texto = await llamarGemini(prompt);
  const json = texto.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "");

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { resumen: texto, acuerdos: [] };
  }

  const obj = parsed as { resumen?: unknown; acuerdos?: unknown };
  const resumen = typeof obj.resumen === "string" ? obj.resumen : texto;
  const acuerdos = Array.isArray(obj.acuerdos)
    ? obj.acuerdos
        .filter((a): a is Record<string, unknown> => typeof a === "object" && a !== null)
        .map((a) => ({
          tema: typeof a.tema === "string" ? a.tema : "",
          acuerdo: typeof a.acuerdo === "string" ? a.acuerdo : "",
          responsable: typeof a.responsable === "string" ? a.responsable : null,
          fecha_limite: typeof a.fecha_limite === "string" ? a.fecha_limite : null,
        }))
    : [];

  return { resumen, acuerdos };
}

export async function generarResumenFinal(contexto: string): Promise<string> {
  const prompt =
    `Sos un asistente que resume, para la empresa, cómo salió una visita de proveedores ` +
    `extranjeros. A partir de la información de abajo (agenda, minutas y tareas registradas), ` +
    `escribí un resumen ejecutivo en español, en 3 a 6 párrafos cortos, que cubra: qué se logró, ` +
    `qué quedó pendiente y cuáles son los próximos pasos. Escribilo en prosa clara, sin títulos ni ` +
    `markdown.\n\n${contexto}`;

  return llamarGemini(prompt);
}
