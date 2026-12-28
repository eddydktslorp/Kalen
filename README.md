# Kalen — Documentación del proyecto

<p align="center">
  <img src="frontend/public/icon.svg" alt="Icono de Kalen" width="112" />
</p>

Calendario académico personal, local-first, sin cuentas ni internet. Sincroniza entre laptop (servidor) y celular por red local.

## 1. Objetivos
- Local-first: datos en el dispositivo (localStorage + JSON del backend).
- Multiplataforma: web, escritorio (Electron/Windows) y Android (Capacitor/APK).
- Sync por red local: laptop = servidor Fastify; celular se conecta y sincroniza.
- Seguridad: emparejamiento por PIN de 6 dígitos + token.
- Tres dominios: eventos, períodos (cuentas regresivas) y horario (bloques de asignaturas).
- Estética fanzine/maximalista con temas personalizables.

## 2. Estructura
~~~
kalen/
  backend/   Servidor Fastify (ESM)
  frontend/  React+Vite+TS+Tailwind (src, public, android, dist)
  desktop/   Electron (app Windows)
  README.md
  BUILD.md
~~~

## 3. Backend (backend/)
- server.js: lógica del servidor local.
- data/: eventos.json, periodos.json, horario.json, pairing.json.
- FileStore: mutex/cola por archivo (serializa read-modify-write), caché por mtimeMs, escritura atómica (tmp+rename), mutate(fn) devuelve {data,changed}.
- mergeById: gana updated mayor; empate -> created mayor; empate -> conserva. Acepta lápidas del cliente (`deleted: { id: timestamp }`) con la misma regla LWW: `updated <= ts` no resucita; `updated > ts` resucita y limpia la lápida. Solo escribe si hubo cambio real.
- Emparejamiento: pase de 6 dígitos + token + `serverId` estable en pairing.json. Tras un emparejamiento correcto el pase rota y el anterior deja de servir. `/api/ping` y `/api/pair` quedan abiertos; `/api/pair/status` solo entrega pase y `ownerToken` a la petición loopback del equipo dueño, mientras un cliente de la LAN solo recibe `paired`. `/api/pair/reset` es exclusivo del dueño. Datos protegidos por X-Kalen-Token cuando paired=true.
- CORS limitado a orígenes localhost, 127.0.0.1, [::1] y capacitor://localhost. El middleware `requireToken` es async (Fastify 5 exige devolver `reply` para cortar una petición).

Endpoints:
- GET /api/ping (abierto): health, serverId, requiresPairing.
- GET /api/pair/status: estado de emparejamiento; PIN y ownerToken solo para el dueño loopback.
- POST /api/pair (abierto): {pin} -> {token, serverId}; el pase se renueva al usarlo.
- POST /api/pair/reset (solo dueño loopback): regenera PIN / desempareja.
- GET /api/state (protegido): conteos, lastSync, latestUpdated.
- GET/POST /api/events, DELETE /api/events/:id.
- GET/POST /api/periods, DELETE /api/periods/:id.
- GET/POST /api/schedule, DELETE /api/schedule/:id (campo blocks).
- GET de los tres dominios devuelve ETag; con `If-None-Match` responde 304 sin cuerpo. POST acepta `{ events|periods|blocks, deleted }`, es idempotente y devuelve el snapshot canónico con su ETag.
Validaciones isValidEvent/Period/Block; MAX_ITEMS_PER_REQUEST=5000.

Estático: FRONTEND_DIST detectado (env KALEN_FRONTEND_DIST -> resourcesPath/frontend-dist -> dist/frontend-dist -> ../frontend/dist). Rutas /, /assets/* (safeResolve anti-traversal), /:file, SPA fallback (index.html salvo /api/*).
Arranque async main() sin top-level await (bundle CJS ok). __dirname ESM/CJS compatible.

## 4. Frontend (frontend/)
React 18 + TS + Vite 7 + Tailwind 3 + framer-motion + date-fns + lucide-react.

src/:
- App.tsx (vistas, modal, props), main.tsx (ErrorBoundary>ThemeProvider>App, registra SW), index.css (tokens CSS), types/index.ts.
- lib/utils.ts (cn, generateId, fechas, COLOR_MAP, getColor, CATEGORY_META, EMOJI_OPTIONS).
- lib/mood.ts (frases dinámicas ~200), lib/platform.ts (rol server/client).
- store/useEvents.ts, usePeriods.ts, useSchedule.ts, ThemeContext.tsx, themes.ts.
- hooks/useToast.tsx.
- components/: HomeView, CalendarView, CalendarGrid, ScheduleView (BlockModal, ConfigModal), SyncView, SettingsView, NotificationsView, EventModal, PeriodCard, EventCard, AlertBanners, BottomNav, ThemePicker, AutoStartToggle, ModalOverlay, ColorField, ErrorBoundary, collage.tsx.
- lib/color.ts + ColorField.tsx: paleta de 7 colores + selector personalizado con rueda cromática, punto de selección, control de brillo, entrada de código hexadecimal y paleta persistente `kalen_custom_colors`.

Detalles:
- ScheduleView: grilla semanal hora×día; days=[1..5]+sáb(6)+dom(0 al final); ROW_H 48 móvil/58 desktop. En móvil las columnas tienen ancho mínimo de 64 px dentro de un contenedor con desplazamiento horizontal; la columna de horas queda fija. Los bloques muestran asignatura, hora, docente, teoría, práctica y nota según el alto disponible, con fondo de alto contraste y texto de 12 px mínimo.
- SyncView: estado + Sincronizar ahora, búsqueda automática de la laptop, pase de 6 dígitos, revisión de cambios pendientes de los tres dominios y acceso al centro de notificaciones. La dirección técnica queda oculta en "Conectar manualmente".
- SettingsView: elige cómo aceptar cambios entrantes, abre el centro de notificaciones, activa notificaciones del sistema y el inicio automático con segundo plano.
- Modales: se renderizan en un portal por encima de la navegación (z-index 60), limitan su alto entre las áreas seguras superior e inferior y bloquean el scroll de fondo. El scrollbar móvil está oculto para no restar ancho.

Stores:
- hooks/useSyncedCollection.ts: motor único para eventos, períodos y bloques. Persiste datos, outbox y descartes; fusiona LWW+tombstones; encola altas/ediciones/borrados; POST idempotente; GET condicional por ETag; reintenta cada 5 s. En `manual` guarda cambios entrantes como solicitudes pendientes con notificación; en `auto` los aplica; en `paused` desactiva los entrantes pero sigue enviando los locales. `applyPending` guarda un subconjunto y `dismissPending` descarta versiones concretas sin resucitarlas en cada sondeo.
- hooks/useSyncSettings.ts: configuración compartida (URL, modo, token), descubrimiento, prueba de conexión real /api/state, emparejamiento y estado agregado de los tres dominios. En escritorio obtiene la URL y el token del backend local; en web servida por Kalen detecta el mismo origen.
- useEvents / usePeriods / useSchedule: CRUD tipado sobre el motor común. Eventos conserva pendingEvents/pendingDeleted; los tres dominios exponen pending, applyPending, dismissPending, syncNow y callbacks de aplicación. usePeriods mantiene computeEndDate, getPeriodProgress, getCountdownText y getPeriodBreakdown; useSchedule mantiene blocks+config local.
- useSyncSettings: recuerda `kalen_server_id`; si se pierde la conexión en Android vuelve a descubrir la red, y al encontrar el mismo servidor actualiza su URL conservando el token. El estado "conectado" depende de los tres dominios, no de una prueba vieja.
- ThemeContext: ThemeMode dark/light; THEMES (kalen, pastel, mono, reef, teal, sandbanks, ocean, neon, orange, acid, hydrangea); tokens CSS inline en <html>; persiste kalen_theme_id/kalen_theme_mode.

## 5. Desktop (desktop/) — Electron
- main.cjs: arranca el backend, registra errores en `KalenData\kalen-error.log`, usa una sola instancia, icono de bandeja y mantiene el servidor activo al ocultar la ventana. El inicio automático usa `--hidden`; al cerrar con autoinicio activo, la app queda en la bandeja. Los datos se guardan en `KalenData` junto al ejecutable (o en `PORTABLE_EXECUTABLE_DIR` para la versión portable).
- `launcher/Kalen.exe` + `afterPack.cjs`: lanzador nativo mínimo que inicia `KalenRuntime.exe --no-sandbox`, limpia `ELECTRON_RUN_AS_NODE` y espera a que la app termine. Así el paquete portable no borra sus archivos temporales mientras Electron aún está iniciando. Electron-builder renombra el binario original y coloca este lanzador como `Kalen.exe` y como alias de compatibilidad `KalenCore.exe`.
- preload.cjs: window.kalenDesktop (isDesktop, platform, getAutoStart, setAutoStart, getServerInfo, notify).
- package.json: appId app.kalen.calendar, extraResources (backend->resources/backend, frontend/dist->resources/frontend-dist), win nsis+portable.
- Build: cd frontend && npm run build; cd desktop && npm run dist.

## 6. Mobile (frontend/android/) — Capacitor
- capacitor.config.ts: appId app.kalen.calendar, webDir dist, allowMixedContent, androidScheme https.
- SystemBars `insetsHandling: 'css'`: inyecta `--safe-area-inset-*` incluso en WebView antiguo; el CSS usa esas variables para header, contenido, modales y navegación. `ThemeContext` ajusta el color de los iconos de la barra de estado.
- MainActivity expone `kalenNative`: IPv4 local, autoinicio, permiso de notificaciones y notificaciones nativas.
- `BootReceiver` arranca Kalen tras el encendido cuando el usuario activó la opción; `KalenAutoStartService` mantiene un servicio en primer plano con notificación persistente. Requiere `RECEIVE_BOOT_COMPLETED`, `FOREGROUND_SERVICE_SPECIAL_USE` y `POST_NOTIFICATIONS`.
- network_security_config con cleartextTrafficPermitted=true (HTTP local).
- APK: npm run build; npx cap sync android; (Android Studio Build APK) o cd android && gradlew.bat assembleDebug.

## 7. Flujo de sincronización
1. La laptop arranca el backend y conserva su `serverId` en pairing.json. Es dueña del servidor: obtiene URL y token por loopback, así que sigue sincronizando aunque el celular se empareje.
2. El celular abre Sync y Kalen busca la laptop automáticamente en la Wi-Fi actual (`/api/ping` en la subred local, puertos 3000, 3100, 3101 y la URL guardada). Elige la primera encontrada; si hay varias, el usuario toca la suya. La dirección manual queda en un panel avanzado.
3. La laptop muestra un pase de 6 dígitos. El celular solo escribe ese pase; POST /api/pair devuelve el token y el servidor rota el pase para que el anterior no se reutilice. El token se guarda en el dispositivo y viaja en X-Kalen-Token.
4. Se guardan servidor, `serverId` y token. Al reabrir la app se retoma la misma sesión. Si el servidor reinicia en la misma dirección, el sondeo se recupera solo en 5 s; si cambia de puerto/IP, el cliente detecta la caída, vuelve a descubrir la red, reconoce el mismo `serverId` y actualiza la URL sin pedir otro pase.
5. Cada alta, edición o borrado se guarda de inmediato en localStorage y en un outbox persistente por dominio. Los cambios sobreviven al cierre de la app y a la pérdida de red.
6. Al reconectar se envía `{ ítems, deleted }` con timestamps del cliente. El backend fusiona, responde el snapshot canónico y el cliente limpia solo lo confirmado; una edición nueva hecha durante el envío permanece en cola.
7. Luego se hace GET condicional con ETag. 304 = no hay cambios y no se descarga nada; 200 = snapshot nuevo. Tras un POST se aprovecha su ETag para el siguiente sondeo.
8. Configuración de cambios entrantes en Ajustes: Automático aplica y envía cada 5 s; Preguntar envía locales y deja cada cambio remoto como solicitud en Notificaciones (Guardar/Descartar); Desactivado ignora cambios entrantes pero sigue enviando los locales. El contador aparece en la barra inferior.
9. Los borrados viajan como lápidas con timestamp. Una edición posterior puede resucitar el ítem; una más vieja no. `overlayOutbox` evita que una respuesta atrasada resucite un borrado local.
10. El estado visible es agregado: conectado/sincronizando/error de autenticación, pendientes por revisar y cambios locales sin enviar.

## 8. Temas
10 paletas × dark/light. Tokens: --bg-base/surface/surface2/raised, --text-primary/muted/dim/faint, --accent(-light/-dark), --accent-2, --accent-3, --border, --glass, --shadow-hard, --event-*, --noise-opacity, --ink, --paper. Utilidades .font-display/.font-grotesk/.font-mono/.glass/.shadow-hard/.noise-overlay/.marquee-track/.glitch-hover. getColor con fallback.

## 9. Convenciones
- Fechas de día a mediodía local (T12:00); nunca toISOString para claves.
- toDateKey -> YYYY-MM-DD local. generateId = timestamp base36+random.
- Ítems con created/updated (ms). Merge determinista (updated, luego created).
- Side effects fuera de updaters. Stores con refs. Animaciones sin layout/width (scaleX). window.kalenDesktop solo Electron.

## 10. Claves localStorage
kalen_events, kalen_periods, kalen_schedule_blocks, kalen_schedule_config, kalen_outbox_events, kalen_outbox_periods, kalen_outbox_schedule, kalen_outbox_events:dismissed, kalen_outbox_periods:dismissed, kalen_outbox_schedule:dismissed, kalen_custom_colors, kalen_server_url, kalen_server_id, kalen_sync_mode, kalen_auto_sync, kalen_client_id, kalen_pair_token, kalen_theme_id, kalen_theme_mode.

## 11. Comandos
- Backend: cd backend && npm install && npm start (:3000)
- Frontend dev: cd frontend && npm install && npm run dev (:5173, proxy /api->:3000)
- Escritorio dev: cd desktop && npm install && npm start
- EXE y APK: seguir los comandos de terminal de BUILD.md.

## 12. Estado
Funciona: eventos, períodos, horario, temas, frases, PWA, sync LWW con tombstones y outbox persistente, pase de un uso + token, centro de notificaciones con guardar/descartar, política de cambios entrantes, autoinicio y segundo plano en escritorio y Android, roles server/client.
Corregido en esta revisión: arranque del EXE, datos en carpeta de usuario, bandeja de sistema, autoinicio oculto, servicio Android y receptor de encendido, notificaciones nativas, descartes persistentes, rueda cromática con código hex y paleta guardada, información completa de bloques de horario.
Pendiente: probar en un dispositivo Android real y confirmar que el fabricante permite el arranque desde `BOOT_COMPLETED`. Mejoras: i18n.

## 13. Licencia

© 2026 **eddydktslorp**. El código original de Kalen se distribuye bajo la [PolyForm Noncommercial License 1.0.0](LICENSE). Puedes usar, copiar, modificar y redistribuir el proyecto sin coste para fines no comerciales, siempre que conserves el aviso de autoría (`Required Notice`) y la licencia. El uso comercial no está permitido. Es una licencia de código disponible, no una licencia de código abierto aprobada por la OSI.

Las dependencias y recursos de terceros conservan sus propias licencias.
