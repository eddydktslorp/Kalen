# Kalen

Calendario académico personal y local-first para Windows y Android. Organiza eventos, períodos y horario; sincroniza la laptop con el celular por la red local y guarda todo en tus dispositivos, sin cuentas ni servicios externos.

Hecho por [eddydktslorp](https://github.com/eddydktslorp). La interfaz usa el sistema de diseño Studio con tokens propios en `frontend/src/styles/studio.css`.

## Descargar · versión 1.1.0

Descargas en [GitHub Releases](https://github.com/eddydktslorp/Kalen/releases/latest):

| Plataforma | Archivo | Uso |
|---|---|---|
| Windows x64 | `Kalen-1.1.0-windows-x64-setup.exe` | Instalador. Recomendado para recibir actualizaciones desde la app. |
| Windows x64 | `Kalen-1.1.0-windows-x64-portable.exe` | Un solo archivo, sin instalación. |
| Android 8+ | `kalen-1.1.0-android-debug.apk` | App Android. Es una compilación de depuración fuera de Play Store. |

El instalador y el APK no están firmados por una autoridad comercial; Windows SmartScreen o Android pueden pedir confirmación. En Android, activa «Instalar apps desconocidas» solo para el archivo elegido. Los datos de escritorio viven en la carpeta `KalenData` junto al ejecutable.

## Capturas

![Inicio con períodos y eventos en Kalen](screenshots/01-inicio.png)

![Horario semanal con tutor, teoría, práctica y nota en cada bloque](screenshots/02-horario.png)

![Ajustes con la búsqueda de actualizaciones integrada](screenshots/03-ajustes-actualizacion.png)

![Sección de apoyo en escritorio con Ko-fi, QR de Yape y Descargar QR](screenshots/04-apoyo-y-autoria.png)

## Qué incluye

- **Eventos, períodos y horario**: altas, ediciones, borrados, cuentas regresivas y bloques semanales con tutor, teoría, práctica, nota y hora.
- **Tema y color**: modo claro u oscuro, paletas curadas, rueda cromática con brillo, código hexadecimal editable y colores personalizados que permanecen guardados.
- **Sincronización LWW por LAN**: laptop como servidor y celular como cliente; pase de un uso, token persistente, tombstones y cola de cambios locales.
- **Control de cambios entrantes**: guardar automáticamente, preguntar por notificaciones o desactivar la entrada sin dejar de enviar tus cambios. Desde Notificaciones puedes guardar o descartar cada solicitud; los descartes no reaparecen.
- **Notificaciones del sistema**: avisos de cambios cuando Kalen no está visible, con permiso nativo en Android y notificaciones de escritorio en Windows.
- **Segundo plano**: inicio automático opcional en la PC o el celular. En escritorio la app queda en la bandeja al cerrar; en Android usa un servicio en primer plano y un receptor de arranque.
- **Apoyo y autoría**: enlaces a Ko-fi y QR de Yape en Ajustes; el QR se puede descargar. Abrir en Yape aparece en el móvil, no en escritorio. Enlace al perfil de GitHub del autor.
- **Actualizador de escritorio**: consulta GitHub Releases, descarga la actualización y pide reiniciar para instalarla.

## Requisitos

- Windows 10 u 11 x64 para el escritorio.
- Android 8.0 o superior para el celular.
- Ambos en la misma red local para sincronizar.
- Node 22 o 24, Rust y Android Studio solo son necesarios para compilar.

## Uso rápido

1. Abre Kalen en la laptop y ve a **Sync**. Allí aparece un pase de seis dígitos.
2. Abre Sync en el celular con la misma Wi-Fi; Kalen busca la laptop automáticamente.
3. Escribe el pase y pulsa **Entrar**. El pase cambia tras usarse; el celular conserva su acceso.
4. En **Ajustes > Cambios y notificaciones** elige **Guardar automáticamente**, **Preguntar** o **Desactivado**.
5. En **Ajustes > Sistema** activa **Iniciar al encender la PC/celular** si quieres que siga disponible en segundo plano.

La sincronización solo funciona mientras la laptop tiene Kalen abierto y ambos equipos comparten red. No hay nube ni servidor público.

## Actualizaciones

La aplicación de escritorio instalada incluye `electron-updater` y consulta las publicaciones de GitHub desde **Ajustes > Actualizaciones**. Primero avisa de la versión nueva; la descarga solo ocurre cuando pulsas **Descargar e instalar** y el reinicio se hace desde **Reiniciar y actualizar**. Al publicar una versión se suben el instalador, el portable, sus `.blockmap`, `latest.yml` y el APK.

La versión portable y el APK no se reemplazan solos: descarga el archivo nuevo desde Releases. La primera versión con actualizador es 1.1.0.

## Apoyo

Si Kalen te sirve, puedes invitar un Ko-fi en [ko-fi.com/eddydktslorp](https://ko-fi.com/eddydktslorp) o apoyar por Yape escaneando el QR de **Ajustes > Apoyo**. El botón **Descargar QR** guarda la imagen; en Android la añade a `Pictures/Kalen` y en escritorio abre el diálogo de guardado. En Android, **Abrir en Yape** envía el QR a la app de Yape o abre Yape si esa versión no acepta imágenes; si no está instalado, abre su página de descarga. En escritorio no se muestra **Abrir en Yape**: solo están el QR y **Descargar QR**.

![QR de Yape para apoyar a Kalen](frontend/public/support/yape-qr.png)

Kalen no procesa pagos ni muestra números de teléfono para donaciones: Ko-fi y Yape se abren en su propia app o web.

## Compilar

Requisitos: Node 22/24, Rust (`cargo`), y para Android Android Studio con JDK y SDK.

```powershell
# Frontend
cd frontend
npm install
npm run build

# Lanzador Rust y app de escritorio
cd ..\desktop
npm install
npm run dist

# Android
cd ..\frontend
npx cap sync android
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
cd android
.\gradlew.bat --no-daemon --console=plain assembleDebug
```

Los resultados quedan en `desktop\dist` (`Kalen-...-setup.exe`, `Kalen-...-portable.exe` y `win-unpacked\Kalen.exe`) y en `frontend\android\app\build\outputs\apk\debug\app-debug.apk`. El detalle está en [BUILD.md](BUILD.md).

### Verificación

```powershell
cd frontend
npm test
npm run build

cd ..\backend
npm test

cd ..\desktop\native
cargo test
cargo build --release
node ..\build-launcher.mjs
```

## Estructura

```text
kalen/
  frontend/   React 18 + TypeScript + Vite + Tailwind + Capacitor Android
  backend/    Fastify local: API, emparejamiento y archivos estáticos
  desktop/    Electron + lanzador Rust + electron-builder
  docs/       Checklist único de calidad para proyectos de eddydktslorp
  screenshots/ Capturas reales de la app de escritorio
  BUILD.md    Guía paso a paso de compilación
```

- El lanzador Rust (`desktop/native`) inicia `KalenRuntime.exe --no-sandbox`, conserva el directorio de trabajo y espera a que termine; así el portable no pierde archivos temporales.
- El backend sirve el frontend compilado, incluidas las imágenes de `/support/`.
- El almacenamiento local usa `localStorage` en la interfaz y archivos JSON en el servidor; consulta el detalle en el código de `frontend/src/hooks` y `backend/server.js`.
- El checklist único de calidad, aplicable a cualquier proyecto de eddydktslorp, está en [docs/criterios-proyectos-eddydktslorp.md](docs/criterios-proyectos-eddydktslorp.md).

## Pruebas

- `frontend`: 15 pruebas de sincronización, color y apoyo, además de la compilación de producción.
- `backend`: 5 pruebas de integración de la API y emparejamiento.
- `desktop/native`: pruebas unitarias del lanzador Rust.
- La firma de Android y el arranque real desde `BOOT_COMPLETED` no se pueden comprobar sin un dispositivo o emulador; la compilación del APK sí se verifica.

## Límites

- No sirve sin la laptop encendida y con Kalen abierto, ni fuera de la red local; no hay relé, cuenta ni nube.
- Solo se publican Windows x64 y Android. No hay build para iOS, macOS ni Linux.
- La base local no está cifrada en reposo; las copias de seguridad son la vía para respaldar los datos.
- El APK es de depuración y el ejecutable de Windows no tiene firma de autenticidad comercial.
- El inicio en segundo plano de Android depende de las restricciones de batería del fabricante; en escritorio, cerrar con autoinicio activo oculta la ventana en la bandeja.
- Las notificaciones requieren permiso del sistema; sin permiso la app sigue funcionando, pero no muestra avisos.
- El actualizador de escritorio cubre la versión instalada. El portable y el APK se actualizan manualmente.
- Los datos no se comparten con terceros; las únicas salidas son los enlaces de apoyo que tú abras y la consulta de actualizaciones a GitHub.

## Licencia

Distribuido bajo la [PolyForm Noncommercial License 1.0.0](LICENSE). El copyright © 2027 y el aviso requerido pertenecen a eddydktslorp. Se permite usar, copiar, modificar y redistribuir para fines no comerciales conservando la licencia y la atribución; el uso comercial no está permitido. No es una licencia de código abierto aprobada por la OSI.

Las dependencias y recursos de terceros mantienen sus licencias propias.
