# Guía de Configuración de Red Local — IP Estática y Router como Switch

Esta guía te permite conectar varias computadoras en red local hacia esta laptop (servidor) para trabajar simultáneamente en **Estadísticas 2.0**, **Club del Diabético**, **ESFAM**, **Vacunación** y **UTA**.

---

## 1. Asignar IP Estática a esta Laptop (Windows 10 / 11)

1. Conecta la laptop al router (preferiblemente por **cable Ethernet** para máxima estabilidad).
2. Abre **PowerShell** y revisa tu configuración actual:
   ```powershell
   ipconfig
   ```
   Anota los valores de tu adaptador activo:
   - **Puerta de enlace predeterminada** (ej. `192.168.1.1` o `192.168.0.1`)
   - **Máscara de subred** (normalmente `255.255.255.0`)
3. Abre **Panel de Control → Redes e Internet → Centro de redes y recursos compartidos → Cambiar configuración del adaptador**.
4. Haz clic derecho en **Ethernet** (o **Wi-Fi**) → **Propiedades** → doble clic en **Protocolo de Internet versión 4 (TCP/IPv4)**.
5. Selecciona **Usar la siguiente dirección IP** y configura (ajusta al segmento de tu router):
   - **Dirección IP:** `192.168.1.50` *(una IP fija fuera del rango DHCP típico, o reservada en el router)*
   - **Máscara de subred:** `255.255.255.0`
   - **Puerta de enlace predeterminada:** `192.168.1.1` *(la IP de tu router principal)*
   - **DNS preferido:** `8.8.8.8` / **DNS alternativo:** `1.1.1.1`
6. Haz clic en **Aceptar** para guardar.

---

## 2. Abrir Puertos en el Firewall de Windows (para que las otras PCs entren)

Ejecuta en **PowerShell como Administrador** en esta laptop:

```powershell
New-NetFirewallRule -DisplayName "CIS Estadisticas 2.0 (3000)" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow
New-NetFirewallRule -DisplayName "CIS Launcher (4000)" -Direction Inbound -Protocol TCP -LocalPort 4000 -Action Allow
New-NetFirewallRule -DisplayName "CIS Proyectos Laravel (8001-8004)" -Direction Inbound -Protocol TCP -LocalPort 8001-8004 -Action Allow
```

> **Importante:** Asegúrate de que tu perfil de red en Windows esté marcado como **Red Privada** (*Configuración → Red e Internet → Propiedades → Perfil de red: Privado*).

---

## 3. Configurar el Router como Switch / Punto de Acceso (LAN Local)

Para usar un router como **switch** y conectar varias computadoras en el mismo entorno local sin doble NAT ni conflictos de IP:

1. **Conecta una PC directamente a un puerto LAN** (puerto amarillo/numerado 1-4, **NO** uses el puerto WAN/Internet azul).
2. Entra al panel del router desde el navegador (normalmente `http://192.168.1.1` o `http://192.168.0.1`, el usuario/clave suele estar en la etiqueta inferior del router).
3. **Cambia la IP LAN del router** para que esté en la misma subred pero sin chocar con la laptop ni el módem principal:
   - Ejemplo si no hay internet (red aislada): deja el router en `192.168.1.1` y la laptop en `192.168.1.50`.
   - Ejemplo si se conecta a otro router con internet (`192.168.1.1`): pon este router secundario en `192.168.1.2`.
4. **Configuración de DHCP:**
   - **Si este router se conecta a otro router principal con internet:** **DESACTIVA el servidor DHCP** en el router secundario (esto lo convierte en un switch puro + Access Point).
   - **Si este router es el ÚNICO equipo de tu red local aislada (sin otro router):** deja el **DHCP ACTIVADO** con rango `192.168.1.100` a `192.168.1.200` para que las otras PCs reciban IP automáticamente, mientras tu laptop mantiene su IP estática `192.168.1.50`.
5. **Conexión física de cables:**
   - Conecta la **laptop servidor** a uno de los puertos **LAN** (ej. LAN 1).
   - Conecta las **otras computadoras** a los demás puertos **LAN** (LAN 2, LAN 3, LAN 4) o por Wi-Fi del mismo router.
   - Si hay router principal con internet, conéctalo también a un puerto **LAN** (nunca al WAN).

---

## 4. Acceder desde las Otras Computadoras

Una vez iniciado **Estadísticas 2.0** (o **CIS Launcher**) en la laptop servidor (`192.168.1.50`), desde cualquier otra PC conectada al router abre el navegador y entra a:

- **Estadísticas 2.0:** `http://192.168.1.50:3000`
- **CIS Launcher (Consola):** `http://192.168.1.50:4000`
- **Club del Diabético:** `http://192.168.1.50:8001`
- **ESFAM / Vacunación / UTA:** puertos `8002`, `8003`, `8004`
