export class TraduccionNoConfigurada extends Error {
  constructor() {
    super("GEMINI_API_KEY no configurada");
    this.name = "TraduccionNoConfigurada";
  }
}

export async function traducirTexto(texto: string, idiomaDestinoEtiqueta: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new TraduccionNoConfigurada();

  const modelo = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey}`;

  const prompt =
    `Traduce el siguiente mensaje al idioma "${idiomaDestinoEtiqueta}". ` +
    `Respondé únicamente con la traducción, sin comillas ni comentarios adicionales.\n\n` +
    `Mensaje:\n${texto}`;

  const respuesta = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });

  if (!respuesta.ok) {
    throw new Error(`Error de la API de Gemini (${respuesta.status})`);
  }

  const data = await respuesta.json();
  const traduccion: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!traduccion) throw new Error("Respuesta inesperada de Gemini");

  return traduccion.trim();
}
