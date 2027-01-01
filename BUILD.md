# Compilar y publicar Kalen

Guía para Windows con PowerShell desde la raíz del proyecto. Necesitas Node 22/24, Rust y, solo para Android, Android Studio con JDK y SDK.

## 1. Frontend

```powershell
cd frontend
npm install
npm run build
```

El resultado queda en `frontend\dist`. Incluye la rueda de color, el centro de notificaciones, Ajustes con el actualizador, el soporte con QR descargable y la imagen en `support\yape-qr.png`.

## 2. Escritorio y lanzador Rust

```powershell
cd ..\desktop
npm install
npm run dist
```

`npm run dist` ejecuta, en orden:

1. `node build-launcher.mjs`: compila `native\Cargo.toml` en modo release y copia `native\target\release\kalen-launcher.exe` a `launcher\Kalen.exe`.
2. `node make-icon.mjs`: regenera `icon.ico` y los iconos Android.
3. `electron-builder --win`: empaqueta NSIS, portable y `win-unpacked`.

`afterPack.cjs` renombra el binario de Electron a `KalenRuntime.exe` y coloca `launcher\Kalen.exe` como `Kalen.exe`; también crea el alias `KalenCore.exe`. El lanzador Rust inicia el núcleo con `--no-sandbox`, conserva los argumentos (por ejemplo `--hidden`), elimina `ELECTRON_RUN_AS_NODE` y espera a que la app termine. Esto permite que el portable no borre sus archivos temporales antes de tiempo.

Resultados:

- `desktop\dist\Kalen-1.1.0-windows-x64-setup.exe` — instalador NSIS.
- `desktop\dist\Kalen-1.1.0-windows-x64-portable.exe` — ejecutable portable.
- `desktop\dist\win-unpacked\Kalen.exe` — copia sin instalar.
- `latest.yml`, `.blockmap` y `app-update.yml` — metadatos para `electron-updater`.

Los datos y `kalen-error.log` se guardan en `KalenData` junto al ejecutable (o en `PORTABLE_EXECUTABLE_DIR` para el portable). El registro de inicio automático usa el instalador; al cerrar con autoinicio activo la ventana se oculta en la bandeja.

Para probar el ejecutable directamente en desarrollo:

```powershell
Start-Process .\launcher\Kalen.exe
```

En esta máquina de desarrollo, si aparece `NSIS Error` durante el empaquetado, usa una carpeta temporal normal:

```powershell
$env:TEMP = 'C:\Users\User\AppData\Local\Temp'
$env:TMP = $env:TEMP
npm run dist
```

## 3. Android

```powershell
cd ..\frontend
npx cap sync android
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
cd android
.\gradlew.bat --no-daemon --console=plain assembleDebug
```

El APK queda en `frontend\android\app\build\outputs\apk\debug\app-debug.apk`. Para publicarlo con el nombre de la release, cópialo como `kalen-1.1.0-android-debug.apk`.

## 4. Pruebas

```powershell
cd frontend
npm test
npm run build

cd ..\backend
npm test

cd ..\desktop\native
cargo test
cargo build --release
```

El lanzador tiene pruebas para la prioridad de nombres del núcleo y la conservación de argumentos. Android solo se compila si hay SDK; el arranque en segundo plano real necesita un dispositivo o emulador.

## 5. Publicar una versión

`electron-builder` tiene `publish` configurado para GitHub (`eddydktslorp/Kalen`) y `electron-updater` consulta esa release. El flujo manual es:

1. Subir la versión en `frontend/package.json`, `desktop/package.json`, `backend/package.json`, `desktop/native/Cargo.toml` y `frontend/android/app/build.gradle`.
2. Reconstruir con los pasos anteriores.
3. Crear la release en GitHub, por ejemplo `v1.1.0`, y subir:
   - `Kalen-1.1.0-windows-x64-setup.exe` y su `.blockmap`.
   - `Kalen-1.1.0-windows-x64-portable.exe` y su `.blockmap`.
   - `latest.yml` (generado por electron-builder y necesario para `electron-updater`).
   - `kalen-1.1.0-android-debug.apk`.
4. En `latest.yml`, el instalador NSIS es el que atiende el actualizador integrado. La versión portable y el APK se descargan manualmente.

La app instalada consulta GitHub desde **Ajustes > Actualizaciones**. Primero muestra la versión disponible; solo descarga cuando pulsas **Descargar e instalar** y pide reiniciar mediante **Reiniciar y actualizar**.

## 6. Probar en desarrollo

```powershell
cd backend
npm install
npm start
```

En otra terminal:

```powershell
cd frontend
npm run dev
```

## 7. Emparejar laptop y celular

1. Abre Kalen en la laptop y deja el equipo encendido.
2. En Sync aparece un pase de seis dígitos.
3. Con la misma Wi-Fi, abre Sync en el celular; la laptop se encuentra automáticamente.
4. Escribe el pase y pulsa **Entrar**.

El pase se renueva al usarse. El celular conserva su token y la sincronización se reanuda cuando ambos vuelven a coincidir en la red.
