# Empaquetado móvil (APK) y escritorio

## APK Android (Capacitor)

1. Instala dependencias (una vez):
    npm install @capacitor/core @capacitor/cli @capacitor/android
2. Construye el frontend:
    npm run build
3. Inicializa y añade Android:
    npx cap add android
4. Copia el build y abre Android Studio:
    npx cap sync android
    npx cap open android
5. En Android Studio: Build > Build Bundle(s) / APK(s) > Build APK(s).

Nota: la app accede al backend por red local, normalmente en el puerto 3100.
El manifest permite cleartext (HTTP local) y la sincronización se configura desde Sync.

## Escritorio portable

Ver la sección 2 de `BUILD.md` en la raíz del proyecto.
