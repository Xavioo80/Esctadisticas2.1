# Estadísticas 1.7 - Sing App Dashboard (Next.js & TypeScript Fullstack)

Plataforma estadística y epidemiológica de salud pública reestructurada y modernizada por completo desde PHP a **Next.js 16 (App Router)**, **React 19**, **TypeScript** y **TailwindCSS / CSS Design Tokens**.

---

## 🚀 Arquitectura del Proyecto

```
c:\xampp\htdocs\laravel\estadisticas-1.7.1-main/
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Layout global con Anti-FOUC y ThemeProvider
│   │   ├── page.tsx               # Analytics Dashboard principal
│   │   ├── globals.css            # Tokens de diseño CSS (Modo Claro / Oscuro)
│   │   ├── (modules)/
│   │   │   ├── tables/page.tsx    # Registros AT1 & Tabla Excel con filtros dinámicos
│   │   │   ├── pacientes/page.tsx # Gestión de pacientes y expedientes clínicos
│   │   │   ├── diagnosticos/page.tsx # Catálogo CIE-10 y vigilancia epidemiológica
│   │   │   ├── medicos/page.tsx   # Directorio médico y cobertura de turnos
│   │   │   ├── informes/page.tsx  # Informes oficiales AT1, AT2, TB9 y Sm107
│   │   │   ├── charts/page.tsx    # Gráficos estadísticos y analíticas de visitas
│   │   │   └── forms/page.tsx     # Captura de consultas y formularios clínicos
│   │   └── api/
│   │       ├── stats/route.ts     # Endpoint de KPIs y métricas en tiempo real
│   │       ├── tables/route.ts    # Endpoint de datos tabulares AT1
│   │       └── pacientes/route.ts # CRUD de pacientes
│   ├── components/
│   │   ├── Sidebar.tsx            # Menú lateral colapsable con grupos de navegación
│   │   ├── Navbar.tsx             # Barra superior con buscador y switch Dark/Light
│   │   ├── StatCard.tsx           # Tarjetas KPI con sparklines SVG
│   │   ├── ExcelTable.tsx         # Tabla interactiva con filtros de Año/Mes y exportación CSV
│   │   └── InteractiveCharts.tsx  # Gráficos dinámicos adaptados a los modos de color
│   ├── context/
│   │   └── ThemeContext.tsx       # Gestor de Tema (Dark / Light + Alt + Shift + D)
│   └── lib/
│       └── db.ts                  # Pool de conexión MySQL (mysql2) con fallback defensivo
├── .env.local                     # Variables de entorno de base de datos MySQL (XAMPP)
├── _legacy_backup/                # Respaldo seguro del código PHP anterior
├── package.json                   # Dependencias de Next.js, React, TypeScript y Tailwind
└── tsconfig.json                  # Configuración estricta de TypeScript
```

---

## 🌓 Sistema de Modo Oscuro y Claro

- **Tokens Centralizados (`src/app/globals.css`)**: Soporte automático con el atributo `[data-theme="dark"]` y `[data-theme="light"]`.
- **Prevención de Parpadeo (Anti-FOUC)**: Script síncrono en el `<head>` de `src/app/layout.tsx`.
- **Persistencia**: Sincronización instantánea en `localStorage` y cookies para compatibilidad universal.
- **Atajo de Teclado**: Presiona `Alt + Shift + D` en cualquier momento para alternar entre Modo Claro y Oscuro.

---

## 🛠️ Comandos de Ejecución

### 1. Iniciar en Modo Desarrollo
```bash
npm run dev
```
La aplicación estará disponible en [http://localhost:3000](http://localhost:3000).

### 2. Compilar para Producción
```bash
npm run build
```

### 3. Ejecutar en Producción
```bash
npm run start
```

---

## 🗄️ Base de Datos MySQL (XAMPP)
La conexión se configura en [.env.local](file:///c:/xampp/htdocs/laravel/estadisticas-1.7.1-main%20%281%29%20-%20copia/estadisticas-1.7.1-main/.env.local):
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=tailadmin_laravel
DB_USER=root
DB_PASSWORD=
```
Si la base de datos local de MySQL no está iniciada en XAMPP, el sistema utiliza datos de contingencia simulados para garantizar que la interfaz y los reportes sigan funcionando sin interrupciones.
