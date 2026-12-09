# Gestión de Visitas (prototipo)

Prototipo interno para organizar visitas de proveedores extranjeros: visitas, agenda,
participantes, chat con traducción automática, minutas asistidas por IA y próximos pasos.

Sin nombre comercial ni branding definidos todavía — es un prototipo de trabajo.

## Stack

- [Next.js](https://nextjs.org) (App Router, TypeScript)
- Instalable como PWA (manifest + service worker básico)
- Pensado para desplegarse en el plan gratuito de Vercel
- Base de datos/backend: Supabase (plan gratuito) — se agrega en un paso siguiente

## Desarrollo local

```bash
npm install
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000).

## Build de producción

```bash
npm run build
npm start
```
