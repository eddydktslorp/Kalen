# Kalen — compilar EXE y APK desde VSCode

## Antes de empezar

1. Abre en VSCode la carpeta del proyecto.
2. Abre la terminal integrada con `Terminal > New Terminal` (PowerShell).
3. Comprueba Node:

```powershell
node -v
npm -v
```

Se recomienda Node 22 o 24. Los comandos siguientes se ejecutan desde la raíz del proyecto en la terminal integrada de VSCode.

## 1. Preparar el frontend

Es obligatorio antes de generar cualquiera de los dos ejecutables:

```powershell
cd frontend
npm install
npm run build
```

El resultado queda en `frontend\dist`.

## 2. Generar el EXE de Windows

```powershell
cd desktop
npm install
node make-icon.mjs
npm run dist
```

Resultados en `desktop\dist`:

- `Kalen Setup 1.0.0.exe`: instalador.
- `Kalen 1.0.0.exe`: versión portable.
- `win-unpacked\Kalen.exe`: ejecutable sin instalar.

El empaquetado ejecuta `afterPack.cjs` automáticamente: renombra el binario de Electron a `KalenRuntime.exe` y coloca el lanzador `Kalen.exe` incluido en `desktop\launcher`, además del alias `KalenCore.exe`. No hace falta ejecutar ningún paso extra. Los datos y el log de la app quedan en `KalenData` junto al ejecutable.

Si se modifica `desktop\launcher\KalenLauncher.cs`, el lanzador puede regenerarse desde la raíz del proyecto:

```powershell
& 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe' /nologo /target:winexe /optimize+ /out:'desktop\launcher\Kalen.exe' /win32icon:'desktop\icon.ico' /reference:System.Windows.Forms.dll 'desktop\launcher\KalenLauncher.cs'
```

Si aparece un error de symlink o `winCodeSign`, activa el Modo desarrollador de Windows y vuelve a ejecutar `npm run dist`. Si el EXE está bloqueado, cierra Kalen y repite el comando.

## 3. Generar el APK de Android

Desde la misma terminal:

```powershell
cd frontend
npx cap sync android
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
cd android
.\gradlew.bat --no-daemon --console=plain assembleDebug
```

El APK queda en:

```text
frontend\android\app\build\outputs\apk\debug\app-debug.apk
```

Si Android Studio está instalado en otra ruta, cambia `JAVA_HOME` por la carpeta `jbr` correspondiente. También puedes abrir el proyecto con `npx cap open android` y usar `Build > Build Bundle(s)/APK(s) > Build APK(s)`.

## 4. Si PowerShell bloquea npm

Usa `npm.cmd` en lugar de `npm`:

```powershell
npm.cmd install
npm.cmd run build
```

## 5. Probar antes de instalar

Para ejecutar en desarrollo:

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

## 6. Emparejamiento

1. Abre Kalen en la computadora y deja el equipo servidor encendido.
2. En Sync de la computadora aparece un pase de 6 dígitos.
3. Con ambos equipos en la misma Wi-Fi, abre Sync en el celular.
4. Kalen encontrará el equipo automáticamente.
5. Escribe el pase y pulsa Entrar.

El pase se renueva después de usarse. El celular conserva su acceso y, si se separan o reinician, la sincronización se reanuda sola cuando vuelvan a estar en la misma red.
