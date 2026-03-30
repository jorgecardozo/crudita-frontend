# Crudita Frontend

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript 5
- Tailwind CSS 4 + shadcn/ui (Radix Nova style)
- Zod 4 para validacion de schemas
- Biome para linting y formatting
- pnpm como package manager

## Arquitectura

Arquitectura modular server-first usando Next.js App Router.

### Estructura de carpetas

```
src/
  app/
    (dashboard)/              # Route group - layout con Navbar + NavigationTabs
      supervisors/            # Modulo Supervisores
      officers/               # Modulo Oficiales
      points-of-sale/         # Modulo Puntos de Venta
  components/
    ui/                       # Componentes shadcn/ui (button, input, table, etc.)
    shared/                   # Componentes compartidos (navbar, filter-panel, form-field)
  lib/                        # Utilidades compartidas (api-client, types, schemas, utils)
  assets/                     # Iconos y fuentes
```

### Estructura de cada modulo

Cada modulo dentro de `(dashboard)/` es autocontenido:

```
modulo/
  page.tsx                    # Pagina principal (lista)
  actions.ts                  # Server Actions ("use server")
  loading.tsx                 # Loading UI (Suspense)
  error.tsx                   # Error boundary
  new/page.tsx                # Pagina de creacion
  [id]/edit/page.tsx          # Pagina de edicion
  components/                 # Componentes propios del modulo (form, table, filters, columns)
  _services/                  # Capa de servicios (llama a apiClient)
```

### Flujo de datos

1. Pages (Server Components) -> Server Actions (`"use server"`)
2. Server Actions validan con Zod -> llaman a `_services/`
3. Services usan `apiClient` (fetch wrapper) -> backend API
4. Despues de mutaciones: `revalidatePath()` para refrescar UI

### Convenciones
- Server Components por defecto, `"use client"` solo cuando es necesario
- Server Actions para todas las mutaciones
- Validacion con Zod schemas en `src/lib/schemas.ts`
- Types en `src/lib/types.ts`
- Path alias: `@/*` -> `./src/*`

## Comandos
- `pnpm dev` - Servidor de desarrollo
- `pnpm build` - Build de produccion
- `pnpm lint` - Linting con Biome
- `pnpm format` - Formateo con Biome
