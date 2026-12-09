import Link from "next/link";

export default function Home() {
  return (
    <main style={{ padding: "2rem", fontFamily: "var(--font-geist-sans)" }}>
      <h1>Gestión de Visitas</h1>
      <p>
        Prototipo interno para organizar visitas de proveedores: agenda,
        participantes, chat con traducción y minutas.
      </p>
      <p style={{ marginTop: "1rem" }}>
        <Link href="/visitas">Ir a Visitas →</Link>
      </p>
    </main>
  );
}
