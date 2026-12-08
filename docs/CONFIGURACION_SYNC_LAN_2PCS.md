# Guía de Sincronización LAN Bidireccional (2 PCs con XAMPP, Sin Internet)

Esta guía documenta **todas las configuraciones separadas** (PC 1, PC 2 y Router) para que **ambas computadoras puedan trabajar de forma independiente** aunque la otra esté apagada, y al conectarse al mismo router (por **Wi-Fi o Ethernet**) unifiquen automáticamente sus datos en ambos sentidos.

> **¿Es necesario copiar el proyecto a la otra PC?**
> - **Sí**, si quieres que la otra PC pueda encender su propio XAMPP y trabajar cuando tu PC esté apagada. Solo se instala **una sola vez** (copiando la carpeta `estadisticas-2.0` o clonando `https://github.com/Xavioo80/Esctadisticas2.1.git`).
> - **No**, si solo vas a usar tu PC encendida como servidor único (en ese caso la otra PC solo abre `http://192.168.0.241:3000` en el navegador).

---

## 1. Configuración del Router (IPs Fijas + Nota sobre Port Forwarding)

1. Entra al panel de tu router (normalmente `http://192.168.0.1` o `http://192.168.1.1`).
2. Ve a **DHCP → Reserva de Direcciones (Address Reservation / Static Leases)** y asigna IPs fijas por dirección MAC:
   - **PC 1 (Mi PC):** `192.168.0.241` *(o tu IP actual en el router)*
   - **PC 2 (La otra PC):** `192.168.0.242`
3. Verifica en **Wireless / Wi-Fi** que la opción **AP Isolation / Aislamiento de clientes** esté **DESACTIVADA** (para que PC 1 y PC 2 puedan verse aunque una o ambas usen Wi-Fi).
4. **Sobre Port Forwarding (Reenvío de puertos):**
   - **En red local sin internet NO necesitas configurar Port Forwarding** en el router, porque el tráfico entre `192.168.0.241` y `192.168.0.242` ocurre dentro de la misma LAN.
   - *(Solo si algún día tuvieran internet y quisieran entrar desde fuera del centro de salud, se abriría Port Forwarding TCP `3000` → `192.168.0.241:3000`; en red local cerrada NO hace falta y es más seguro dejarlo cerrado).*

---

## 2. Configuración de Mi PC (PC-1)

Abre **PowerShell como Administrador** dentro de la carpeta del proyecto (`C:\xampp\htdocs\laravel\laravel\estadisticas-cis\estadisticas-2.0`) y ejecuta:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\lan-sync\configurar-pc-lan.ps1 `
  -NodeId PC-1 `
  -LocalIp 192.168.0.241 `
  -PeerIp 192.168.0.242 `
  -Secret "CIS-2026-CLAVE-COMPARTIDA"
```

### Qué configura automáticamente en PC-1:
- **MySQL (`C:\xampp\mysql\bin\my.ini`)** *(con respaldo automático `.bak`)*:
  ```ini
  server-id = 1
  auto_increment_increment = 2
  auto_increment_offset = 1
  ```
  *(PC-1 genera solo IDs **impares**: `1, 3, 5, 7...`, así jamás choca con PC-2).*
- **Firewall de Windows**: Abre TCP `3000` en red privada.
- **Archivo aparte `lan-sync.config.json`**:
  ```json
  {
    "nodeId": "PC-1",
    "nodeName": "PC Principal",
    "autoIncrementOffset": 1,
    "localIp": "192.168.0.241",
    "peerUrl": "http://192.168.0.242:3000",
    "secret": "CIS-2026-CLAVE-COMPARTIDA",
    "autoSyncEnabled": true,
    "autoSyncMinutes": 5,
    "lastSyncAt": null
  }
  ```

---

## 3. Configuración de La Otra PC (PC-2)

1. Instala **XAMPP** y **Node.js** en PC-2.
2. Copia la carpeta `estadisticas-2.0` (o clona el repositorio) en PC-2 e importa el respaldo inicial de la base de datos `tailadmin_laravel` en phpMyAdmin (para que ambas empiecen con la misma base).
3. Abre **PowerShell como Administrador** en la carpeta `estadisticas-2.0` de PC-2 y ejecuta:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\lan-sync\configurar-pc-lan.ps1 `
  -NodeId PC-2 `
  -LocalIp 192.168.0.242 `
  -PeerIp 192.168.0.241 `
  -Secret "CIS-2026-CLAVE-COMPARTIDA"
```

### Qué configura automáticamente en PC-2:
- **MySQL (`C:\xampp\mysql\bin\my.ini`)**:
  ```ini
  server-id = 2
  auto_increment_increment = 2
  auto_increment_offset = 2
  ```
  *(PC-2 genera solo IDs **pares**: `2, 4, 6, 8...`).*
- **Firewall de Windows**: Abre TCP `3000` en red privada.
- **Archivo aparte `lan-sync.config.json`**: apunta a `http://192.168.0.241:3000` con la misma clave `CIS-2026-CLAVE-COMPARTIDA`.

---

## 4. Cómo trabajar en el día a día

1. **Cuando una persona no esté (PC apagada):**
   - La PC encendida abre su propio **CIS-Launcher.exe** → inicia **MySQL** y **Estadísticas 2.0** → trabaja normalmente en `http://localhost:3000`.
2. **Cuando ambas PCs estén encendidas en el mismo router:**
   - Entra en cualquiera de las dos a **`/sincronizacion-lan`** (en el menú lateral → **Sincronización LAN**).
   - Verás el estado de la PC compañera como **`CONECTADA`**.
   - Pulsa **«Sincronizar Ahora»** (o **«Sync Completa»** la primera vez):
     - Trae todos los registros nuevos/editados de la otra PC.
     - Envía todos tus registros nuevos/editados hacia la otra PC.
     - Unifica `pacientes` sin duplicados (respetando `UNIQUE (dni_limpio)`), `registros_globales`, `informes`, `notificaciones_svs`, `medicos`, `colonias`, `embarazadas`, `puerperas`, `cronicos`, `uta_vigilancia`, `menores_5`, `adolescentes`, `datos_adulto_mayor`, `notas` y `tareas`.
