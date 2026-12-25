import type { CapacitorConfig } from '@capacitor/cli'

// Configuración de Capacitor para empaquetar Kalen como app Android (APK).
// La app carga el build de Vite desde el bundle local (webDir: 'dist').
// La sincronización con el backend se hace por red local (URL configurable en Sync).
const config: CapacitorConfig = {
  appId: 'app.kalen.calendar',
  appName: 'Kalen',
  webDir: 'dist',
  android: {
    // Permite HTTP en claro para hablar con el backend en la red local.
    allowMixedContent: true,
  },
  server: {
    // HTTPS scheme por defecto; el cleartext se configura en el manifest.
    androidScheme: 'https',
  },
  plugins: {
    SystemBars: {
      // En Android 15+ el WebView va edge-to-edge. El modo "css" inyecta
      // --safe-area-inset-* también en WebViews antiguos (< Chromium 140),
      // evitando que el título quede debajo de la barra de estado.
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'DEFAULT',
    },
  },
}

export default config
