# Criterios para proyectos de eddydktslorp

Lista de trabajo para revisar un proyecto antes de darlo por terminado. Los trece primeros puntos son los checks del panel de Dakota Helper; después están las reglas que fueron apareciendo en Kalen y que también sirven para los demás proyectos.

## Los trece checks base

### 1. Código optimizado: Rust real y Android real

- El proyecto de escritorio debe incluir Rust auténtico: `Cargo.toml`, código `.rs` y un artefacto compilado. Una mención en el README o un comentario no cuenta.
- En Kalen el runtime de escritorio sigue siendo Electron, pero el lanzador que arranca el núcleo y espera a que termine está escrito en Rust en `desktop/native`. Ese componente es real y se compila en cada `npm run dist`.
- Android debe ser una app real: proyecto con `AndroidManifest.xml`, código nativo cuando la función lo necesite y un APK que se pueda instalar.
- Verificar que el binario Rust y el APK se construyan desde el repositorio, no que sean archivos sueltos sin fuente.

### 2. Código depurado, sin restos

- No dejar marcas de pendientes en el código, instrucciones de pausa de depuración ni salidas de consola para depurar.
- No versionar archivos temporales, copias de respaldo, registros de error, capturas de prueba ni carpetas generadas como `node_modules`, `dist`, `build`, `target` o `.gradle`.
- El `.gitignore` debe cubrir los temporales y los binarios de trabajo; lo que se publica como entrega va en la release, no en el historial.
- Al cerrar una ronda: borrar scripts de prueba, cerrar procesos de test y revisar `git status` antes de hacer el commit.

### 3. Datos sensibles limpios

- No versionar rutas con nombre de usuario, correos, teléfonos, tokens, claves privadas, contraseñas ni secretos. Esto incluye README, capturas, notas de release y archivos de configuración.
- Los valores de ejemplo deben ser claramente inventados y las credenciales reales viven en variables de entorno o en el gestor de secretos.
- En Kalen se quitó el número de Yape de la app, del README, de las capturas y de la release; se conserva solo el QR y la acción de abrir o descargar.
- Cuando se pide quitar un dato, buscar en todo el repositorio y también en los artefactos publicados.

### 4. Autoría actualizada

- README, licencia y configuración de build deben reconocer a eddydktslorp.
- Revisar al menos `package.json`, `Cargo.toml`, `build.gradle` o el manifiesto Android, según las plataformas del proyecto.
- La autoría en metadatos no sustituye la marca visible dentro de la app del check 12.

### 5. Apoyo dentro de Ajustes

- Debe haber un botón, enlace o QR de donación en la pantalla de Ajustes o en una pantalla de soporte de la app. Solo documentarlo en el README no cumple.
- En Kalen: Ko-fi y QR de Yape en **Ajustes > Apoyo**.
- El QR debe tener un botón **Descargar QR** al lado de las acciones de Yape.
- **Abrir en Yape** se muestra en móvil. En escritorio no existe una app de Yape, así que no se muestra ese botón: quedan el QR y **Descargar QR**.
- En Android, **Abrir en Yape** intenta compartir el QR con la app instalada o abrir Yape; en navegador abre el sitio oficial. El QR se guarda en `Pictures/Kalen` en Android; en escritorio y web se descarga como imagen.
- No mostrar números de teléfono ni datos personales del autor en esta sección.

### 6. Licencia no comercial con atribución

- Usar una licencia que permita uso no comercial con atribución, explícita y visible. En Kalen se usa PolyForm Noncommercial 1.0.0.
- No sirven MIT, Apache, BSD, GPL o AGPL como licencia principal para este check.
- El archivo de licencia debe nombrar al autor y el README debe explicar la licencia en una frase concreta.
- Respetar las licencias de las dependencias. El panel solo avisa; no cambia licencias automáticamente.

### 7. Diseño Studio explícito

- La interfaz debe usar de forma comprobable el sistema Studio: `StudioProvider`, `studio.css`, tokens `--studio`, `data-studio` o nombres equivalentes.
- No cuentan las menciones a Android Studio, Visual Studio ni etiquetas decorativas.
- En Kalen el tema y los estilos usan tokens propios y el pie de Ajustes muestra «Diseño Studio».
- Comprobar que el sistema se aplique en la interfaz real, no solo que el archivo exista.

### 8. Última release pública

- La versión más reciente del proyecto debe existir como release pública, no borrador ni prerelease.
- Debe incluir los activos que el README promete; para Kalen: instalador, portable, APK, `.blockmap`, `latest.yml` y sumas SHA-256.
- Mantener la misma versión en frontend, escritorio, backend y Android antes de compilar.
- Verificar la release por API: etiqueta, commit, nombres, tamaños y hashes.
- Si se pide reemplazar una versión existente, se reemplazan todos sus activos y se recalcula `SHA256SUMS.txt`; no se mezclan archivos viejos con nuevos. Si es una versión nueva, subir versión, etiqueta y activos juntos.
- La descripción de la release debe reflejar el comportamiento real, especialmente cambios de interfaz.

### 9. Recursos base y extras

- Base: README, licencia, configuración de build y assets que la app carga.
- Extras valorados: documentación adicional, pruebas y flujos de CI.
- Las pruebas deben cubrir lógica de riesgo. En Kalen hay pruebas del motor de sincronización, del selector de color, del backend, del lanzador y del contrato de descarga del QR.
- Un README extenso no compensa un activo faltante.

### 10. Imágenes de uso

- Al menos tres capturas reales o una presentación del proyecto. Los iconos, logos, banners y pantallas de carga no cuentan.
- En Kalen las capturas están en `screenshots/` y se insertan en el README con una descripción concreta.
- Regenerarlas después de cualquier cambio visible de la interfaz: la captura de apoyo debe coincidir con los botones actuales.
- Revisar que las capturas no muestran datos personales, números de teléfono ni información de prueba confidencial.

### 11. Actualizador integrado

- La app debe tener un mecanismo real de actualización dentro de la interfaz. Un enlace a GitHub Releases no basta.
- En Kalen: `electron-updater` en la app de escritorio instalada. **Ajustes > Actualizaciones** consulta GitHub Releases, avisa de una versión nueva, descarga solo cuando el usuario lo pide y permite reiniciar para instalar.
- El empaquetado debe generar `latest.yml`, `.blockmap` y `app-update.yml`, y la release debe subirlos junto al instalador. Si falta `latest.yml`, la app no puede actualizar.
- Dejar claro en la documentación qué plataformas se actualizan solas. En Kalen el portable y el APK se descargan e instalan manualmente; Android no tiene compra ni Play Store.
- No descargar ni reiniciar sin consentimiento del usuario.

### 12. Marca de autoría dentro de la app

- La interfaz debe mostrar una etiqueta visible del tipo «Por eddydktslorp», normalmente al final de Ajustes, con un enlace clicable a `https://github.com/eddydktslorp`.
- No cuenta si solo aparece en README, en la licencia, en los metadatos o como texto incrustado en el binario.
- Verificar que el enlace abra el perfil en navegador o navegador externo, según la plataforma.

### 13. README y commits con voz propia

- README concreto desde la primera línea: qué hace, para quién y en qué plataformas funciona.
- Quick start con comandos copiables en bloques de PowerShell y requisitos reales.
- Explicar límites explícitos: sin nube, la sincronización necesita la laptop abierta, el APK es de depuración, el portable no se actualiza solo, etc.
- Nada de relleno de marketing ni frases simétricas de escaparate. Preferir cifras, comportamiento y frases que alguien mantendría dentro de seis meses. No usar etiquetas que suenen a IA o a producto genérico; nombrar lo que hay, por ejemplo «Calendario académico personal».
- Incluir autoría, apoyo, licencia y enlace a las capturas.
- En los últimos diez commits, al menos el 80 % deben usar prefijo Conventional (`feat`, `fix`, `build`, `ci`, `refactor`, `chore`, `docs`, `test`, `perf`, `style`, `revert`).
- Al menos el 50 % de esos diez commits deben tener un cuerpo útil de 30 caracteres o más; el cuerpo explica el porqué, la alternativa descartada o el efecto secundario, no repite el diff.
- Ningún asunto de más de 72 caracteres. Título en imperativo y presente, con alcance cuando aporte: `fix(sync): ...`.
- Los cambios de dependencias o herramientas van como `build`; los de CI como `ci`; las versiones y limpieza como `chore`.

## Reglas acumuladas de producto y mantenimiento

### 14. Local-first y privacidad por diseño

- Los datos del usuario viven en el dispositivo: almacenamiento local del cliente y archivos JSON del servidor en escritorio. No hay cuentas, nube, anuncios ni rastreadores.
- La sincronización es por red local; documentar que no hay relé ni servidor público.
- Las salidas de red permitidas deben estar justificadas: comprobar actualizaciones y los enlaces de apoyo que el usuario decide abrir.
- No pedir permisos de Android por adelantado. Pedir permiso de notificaciones y red local cuando una función lo necesita.

### 15. Los datos del usuario no se pueden perder

- Los datos de escritorio deben estar en una carpeta persistente de usuario (en Kalen, `KalenData` junto al ejecutable o la carpeta del portable) y no dentro de `resources`, que el empaquetado reemplaza.
- Las actualizaciones y recompilaciones no deben borrar eventos, períodos, horario ni tokens de emparejamiento.
- Mantener escritura atómica y una cola de cambios locales persistentes en el motor de sincronización.
- Si se guardan colores o preferencias personalizadas, sobreviven al cierre y a la actualización.

### 16. Sincronización con reglas explícitas

- Definir resolución de conflictos: en Kalen es LWW por `updated`, con tombstones para borrados; a igual timestamp se desempata de forma determinista.
- Toda escritura debe ser idempotente y el servidor devuelve el estado canónico.
- Usar ETag y GET condicional para no descargar lo que no cambió.
- La cola de salida (outbox) guarda altas, ediciones y borrados aunque no haya red. Una edición nueva durante un envío no puede perderse.
- Un emparejamiento exitoso rota el pase; el token no se muestra por la LAN sin control; las rutas de emparejamiento y los CORS están limitados a los orígenes necesarios.
- El estado de éxito no se declara por una prueba vieja: se agrega el estado de todos los dominios.

### 17. Política de cambios entrantes y notificaciones

- Debe existir una política clara y visible en Ajustes: guardar automáticamente, preguntar por notificaciones o desactivar cambios entrantes.
- En «Preguntar», cada cambio remoto se presenta como solicitud con **Guardar** y **Descartar**. Descartar una versión no debe resucitarla en cada sondeo.
- Desactivar cambios entrantes no detiene el envío de los cambios locales ni el sondeo.
- Las notificaciones del sistema se piden con permiso y solo cuando la app no está visible; dentro de la app se usa el centro de notificaciones.
- En Android, cerrar el centro de notificaciones puede usar una actividad, pero los cambios pendientes deben persistir.

### 18. Segundo plano e inicio automático con límites honestos

- El inicio automático debe ser opcional y estar en Ajustes; en escritorio usa bandeja y ventana oculta si se pide, y cierra limpio.
- En Android, un servicio en primer plano y un receptor de arranque cubren el caso, siempre que el usuario active la opción.
- Documentar que los fabricantes pueden bloquear el arranque desde `BOOT_COMPLETED` y que el ahorro de batería puede matar el servicio.
- No prometer funcionamiento en la nube ni actualización automática de una compilación de depuración.

### 19. Interfaz usable, accesible y coherente

- Los modales se montan en un portal por encima de la navegación, respetan hora segura y no bloquean el scroll de fondo.
- En móvil, los controles tienen al menos 40–44 píxeles de alto; los botones y enlaces tienen nombre accesible.
- El horario debe caber sin texto cortado; la rejilla puede desplazarse horizontalmente en pantallas pequeñas y mantener la columna de horas visible.
- En cada bloque del horario mostrar la información que quepa según su alto: asignatura, hora, docente, teoría, práctica y nota. El título completo también debe estar disponible.
- Los campos de color necesitan una forma de volver al valor válido si el código hex escrito no es correcto; la paleta personalizada se guarda y no desaparece al elegir otro color.
- Evitar estilos que amplíen la página sin control; revisar el resultado con capturas reales antes de publicar.

### 20. Código legible sin ruido

- No añadir comentarios que repitan lo que dice la línea; reservarlos para decisiones no obvias.
- No dejar registros de depuración ni mensajes de consola de prueba en la app.
- Preferir funciones pequeñas, nombres claros y datos tipados; los efectos externos van fuera de actualizadores de estado.
- Las fechas de día se manejan con claves locales (`YYYY-MM-DD`), evitando `toISOString` para ellas.
- No mezclar idiomas en la interfaz: textos para el usuario en español, identificadores del código en inglés.

### 21. Documentación de límites y honestidad de pruebas

- El README debe decir lo que no funciona o lo que no se pudo probar. Si no se probó en un Android físico, se indica.
- No afirmar que el inicio automático funciona en todos los fabricantes si solo se compiló.
- Los requisitos de compilación (Node, Rust, JDK, SDK de Android) y los comandos van juntos en un bloque copiable.
- `BUILD.md` explica el flujo completo; el README enlaza a él en vez de duplicar todos los pasos.
- Las pruebas automatizadas no sustituyen una comprobación de la app empaquetada: abrir el ejecutable de `win-unpacked` o la release instalada y revisar al menos las pantallas clave.

### 22. Flujo de cierre de una entrega

1. Implementar el cambio y actualizar textos, documentación y pruebas.
2. Pasar pruebas de frontend, backend y lanzador; compilar frontend.
3. Sincronizar Capacitor y compilar el APK cuando haya cambios web o Android.
4. Empaquetar escritorio con el frontend y el backend ya compilados y con las dependencias de producción presentes.
5. Copiar los artefactos a `artifacts/`, actualizar `latest.yml`, `.blockmap`, el APK y `SHA256SUMS.txt`; comprobar los hashes.
6. Regenerar las capturas afectadas y revisar que no muestran datos personales.
7. Hacer commits temáticos con Conventional Commits y cuerpo útil; revisar que el árbol quede limpio.
8. Subir `main` y la etiqueta de versión; crear o reemplazar la release pública con todos sus activos y el cuerpo actualizado.
9. Consultar la release por API para confirmar etiqueta, commit, nombres, tamaños y hashes; cerrar procesos de prueba.
10. Entregar un resumen en español con lo cambiado, las pruebas realizadas, los artefactos publicados y las limitaciones (por ejemplo, dispositivo Android no disponible).

## Orden rápido de revisión

- [ ] Rust y Android reales, build reproducible.
- [ ] Higiene del código y datos sensibles.
- [ ] Autoría en README, licencia, build y Ajustes.
- [ ] Apoyo dentro de Ajustes con QR descargable; en escritorio sin botón Abrir en Yape.
- [ ] Licencia no comercial y sistema Studio explícito.
- [ ] Actualizador real y versión coherente en todas las plataformas.
- [ ] Release pública con todos los activos y hashes verificados.
- [ ] Al menos tres capturas reales, actualizadas.
- [ ] README con Quick Start, límites y licencia.
- [ ] Últimos diez commits con prefijo, asunto breve y cuerpo que explique el porqué.
- [ ] Sin procesos abiertos, temporales ni archivos sin commitear.
