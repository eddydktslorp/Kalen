# Checklist de calidad para proyectos de eddydktslorp

Un solo listado de criterios, aplicable a cualquier proyecto de eddydktslorp sin importar el lenguaje ni la plataforma. Cada punto es un check que se debe cumplir según el alcance real de cada proyecto antes de cerrar una entrega: un proyecto de escritorio no necesita APK y una app móvil no necesita Rust. La evidencia debe estar en el repositorio o en la release, no solo en una conversación: una fuente versionada, una prueba que pasa, una captura real, un registro de compilación, un activo de release con su hash o un enlace público al commit.

## Cómo leer los criterios

- **Cumple:** hay evidencia rastreable en el repositorio, la release o una prueba.
- **Por revisar:** la evidencia falta o no coincide con lo que se pide.
- **No aplica:** el proyecto no tiene esa capacidad por diseño. No suma, no divide y no se exige una implementación artificial. Por ejemplo, la sincronización solo se evalúa en Kalen, Astronium y SOLES.
- **Evidencia:** fuente versionada, prueba que pasa, captura real, registro de compilación, activo de release con su hash o enlace público al commit. Una conversación no sustituye la evidencia.

## Mapa de los 22 criterios

- **Alcance y base (1–6):** código optimizado, higiene, privacidad, autoría en docs/build, apoyo dentro de la app y licencia vigente.
- **Producto y entrega (7–12):** diseño Studio, release pública, recursos, capturas de uso, actualizador y marca de autoría en la app.
- **Documentación y trazabilidad (13–15):** README, commits y persistencia.
- **Datos (16–18):** sincronización, cambios entrantes y autoarranque. Los dos primeros se omiten si el proyecto no sincroniza.
- **Experiencia y cierre (19–22):** interfaz, código legible, pruebas honestas y publicación reproducible.
- **Apéndice:** plantilla breve de apoyo para el cierre del README.

## 1. Código optimizado: Rust de escritorio y app Android cuando correspondan

- **Alcance por proyecto.** La app Android se exige solo a los proyectos que la contemplan: Kalen (1), Lumen PDF (5), Fake Impostor (6), Astronium (7) y SOLES (8). No se exige a CopyMaster (2), Descargador Universal (3) ni PDF-Shrink (4), que son proyectos de escritorio.
- **Rust en escritorio.** Se exige a todo proyecto con objetivo de escritorio (1, 2, 3, 4, 5, 7 y 8): `Cargo.toml`, código fuente `.rs`, un binario compilado y un build reproducible desde el repositorio. Fake Impostor (6) es una app móvil sin objetivo de escritorio y no necesita Rust.
- **Android.** Cuando corresponde, debe ser una app real: proyecto con `AndroidManifest.xml`, código nativo cuando la función lo necesite y un APK instalable.
- No cuentan una mención en el README, un archivo aislado sin proyecto ni una captura de pantalla.
- Si la app de escritorio usa Electron u otro runtime, el componente Rust debe ser funcional y arrastrarse al empaquetado. Si es Tauri, el núcleo Rust ya debe estar presente.
- Evidencia: fuentes, manifiestos de build y comandos que produzcan el binario y, cuando corresponda, el APK.

Resumen de plataformas exigidas:

| Proyecto | Rust de escritorio | App Android |
| --- | --- | --- |
| Kalen (1) | Sí | Sí |
| CopyMaster (2) | Sí | No requerida |
| Descargador Universal (3) | Sí | No requerida |
| PDF-Shrink (4) | Sí | No requerida |
| Lumen PDF (5) | Sí | Sí |
| Fake Impostor (6) | No requerido | Sí |
| Astronium (7) | Sí | Sí |
| SOLES (8) | Sí | Sí |

## 2. Higiene del repositorio y del código

- Sin marcas de trabajo pendiente, puntos de interrupción ni trazas de depuración en el código que se publica.
- Sin código comentado que ya no se usa, sin logs de prueba y sin salidas de consola añadidas para depurar.
- Sin archivos temporales, copias de respaldo, registros de error, capturas viejas ni carpetas generadas como `node_modules`, `dist`, `build`, `target` o `.gradle` dentro del historial.
- Los binarios de trabajo y los temporales deben quedar ignorados. Las entregas van en releases o en la carpeta de artefactos definida por el proyecto.
- Evidencia: `git status` limpio y revisión de los archivos rastreados.

## 3. Privacidad y datos sensibles

- No versionar rutas con nombre de usuario, correos, teléfonos, tokens, contraseñas, claves privadas ni cadenas de conexión con credenciales. Esto incluye código, README, documentación, configuración, capturas y cuerpo de las releases.
- Las credenciales reales viven en variables de entorno o en un gestor de secretos. Los archivos temporales que contengan secretos se borran al terminar.
- Los datos de ejemplo deben ser ficticios o claramente anonimizados.
- La app debe ser local-first siempre que el producto lo permita: datos en el dispositivo y en almacenamiento local, sin cuentas ni nube obligatoria. Las salidas de red deben estar justificadas.
- No pedir permisos del sistema antes de que una función los necesite.
- Evidencia: búsqueda en todo el repositorio y revisión de los activos publicados.

## 4. Autoría en documentación y configuración

- README, licencia y configuración de build deben reconocer a eddydktslorp.
- Revisar al menos el gestor de paquetes, el manifiesto de Rust o Tauri, Gradle, el manifiesto Android y el empaquetador de escritorio, según las plataformas del proyecto.
- La autoría en metadatos no reemplaza la marca visible dentro de la app.

## 5. Apoyo dentro de la app

- Debe haber un enlace, botón o QR de donación en Ajustes o en una pantalla de soporte de la app. Solo documentarlo en el README no cumple.
- Si se muestra un QR, debe ofrecer un botón **Descargar QR** junto a las acciones de la plataforma de pago.
- En escritorio no se muestran acciones que dependan de una app móvil inexistente. Solo se habilitan las opciones que funcionan en esa plataforma.
- En Android, la descarga debe guardar la imagen en una ubicación visible para el usuario; en navegador o escritorio debe descargarse como archivo.
- No mostrar números de teléfono ni datos personales del autor en esta sección.
- Evidencia: componente de Ajustes, recurso del QR, prueba de descarga y captura de la interfaz.

Para el README no se copia este bloque técnico dentro de Ajustes. El apoyo del README va al final y resumido; la plantilla está en el apéndice.

## 6. Licencia no comercial con atribución y año vigente

- Debe existir una licencia explícita que permita uso no comercial con atribución, por ejemplo PolyForm Noncommercial 1.0.0.
- No sirven MIT, Apache, BSD, GPL o AGPL como licencia principal para este check.
- El archivo de licencia debe nombrar al autor y el README debe explicar la licencia en una frase concreta.
- El aviso de copyright de la licencia debe tener actualizado el año que corresponde según la fecha vigente (2027 al revisar esta versión). Un aviso con un año anterior no cumple: se corrige el año en la licencia, el NOTICE y la documentación que lo mencione.
- Respetar las licencias de las dependencias y recursos de terceros.

## 7. Sistema de diseño Studio explícito

- La interfaz debe usar de forma comprobable el sistema Studio: `StudioProvider`, `studio.css`, tokens `--studio`, `data-studio` o mecanismos equivalentes.
- No cuentan las menciones a Android Studio, Visual Studio ni etiquetas decorativas.
- El sistema debe aplicarse a la interfaz real, no solo existir como archivo.
- Evidencia: proveedor, tokens, estilos aplicados y una sección visible que identifique el diseño.

## 8. Última release pública y coherente

- La versión más reciente debe existir como release pública, no borrador ni prerelease.
- La versión debe coincidir en frontend, escritorio, backend, Android y cualquier manifiesto.
- Deben estar todos los activos que promete el README: instalador, portable, APK, mapas de bloque, metadatos del actualizador y sumas de verificación.
- Verificar por API: etiqueta, commit, nombres, tamaños y hashes.
- Si se reemplaza una versión existente, se mueve el tag al commit correspondiente y se reemplazan todos los activos y sumas; no se pueden mezclar archivos viejos con nuevos.
- La descripción de la release debe reflejar el comportamiento real de la versión.

## 9. Recursos base y extras

- Base: README, licencia, configuración de build y assets que la app carga.
- Extras valorados: documentación adicional, pruebas y flujos de CI.
- Las pruebas deben cubrir la lógica de riesgo: persistencia, sincronización, permisos, actualizaciones, selector de color, descargas o el dominio principal del proyecto.
- Un README extenso no compensa un activo faltante.

## 10. Capturas de uso reales

- Al menos tres capturas reales o una presentación del proyecto. Los iconos, logos, banners y pantallas de carga no cuentan.
- Deben estar en una carpeta rastreable y enlazadas desde el README con texto descriptivo.
- Se regeneran después de cualquier cambio visible de la interfaz.
- Revisar que no muestren datos personales, números de teléfono ni información confidencial.

## 11. Actualizador integrado

- La app debe tener un mecanismo real de actualización dentro de la interfaz. Un enlace a GitHub Releases no basta.
- Debe consultar si hay una versión nueva, avisar al usuario y descargar solo con su consentimiento. La instalación o el reinicio también deben ser una acción explícita.
- El empaquetado debe generar los metadatos que necesita el actualizador y la release debe publicarlos.
- Documentar qué plataformas se actualizan solas y cuáles se actualizan manualmente. No prometer actualización automática en una plataforma que no la tiene.
- Evidencia: dependencia o implementación real, handler de la app, configuración del empaquetado, metadatos publicados y prueba del flujo.

## 12. Marca de autoría dentro de la app

- La interfaz debe mostrar una etiqueta visible del tipo «Por eddydktslorp», normalmente al final de Ajustes o en la pantalla de soporte.
- Debe ser clicable y abrir el perfil `https://github.com/eddydktslorp`.
- No cuenta si solo aparece en README, en la licencia, en los metadatos del binario o como texto incrustado en una imagen.

## 13. README claro, honesto y con voz propia

- Desde la primera línea debe quedar claro qué hace el proyecto, para quién y en qué plataformas funciona.
- Organizar el README en este orden: qué hace y para quién, inicio rápido con comandos copiables, requisitos reales, enlace a la guía de compilación, capturas, límites, autoría y licencia.
- Incluir el apoyo **al final del README**, después del resto del contenido y en una sola sección breve. Basta una línea con Ko-fi y, como opción, el enlace al QR de Yape. No repetirlo en la introducción ni entre las instrucciones; no pegar bloques largos ni varias imágenes. Usar la plantilla del apéndice.
- Explicar los límites: qué no funciona, qué plataformas no existen, qué se actualiza manualmente y qué depende de permisos o servicios externos.
- Sin relleno de marketing ni frases simétricas de escaparate. Preferir cifras, comportamiento y frases que alguien mantenga dentro de seis meses.
- No usar etiquetas que suenen a IA ni a producto genérico; nombrar lo que hay.

## 14. Commits legibles y trazables

- En los últimos diez commits, al menos el 80 % deben usar prefijo Conventional (`feat`, `fix`, `build`, `ci`, `refactor`, `chore`, `docs`, `test`, `perf`, `style`, `revert`).
- Al menos el 50 % de esos diez commits deben tener un cuerpo útil de 30 caracteres o más. El cuerpo explica el porqué, la alternativa descartada o el efecto secundario, no repite el diff.
- Ningún asunto de más de 72 caracteres. Título en imperativo y presente, con alcance cuando aporte.
- Los cambios de dependencias o herramientas van como `build`; los de CI como `ci`; las versiones y la limpieza como `chore`.
- Separar los cambios en commits temáticos y dejar el árbol limpio al terminar.

## 15. Datos persistentes y migraciones seguras

- Los datos de escritorio deben quedar en una carpeta persistente del usuario o junto al ejecutable, nunca dentro de `resources` ni de una carpeta que el empaquetado reemplace.
- Las actualizaciones y recompilaciones no deben borrar eventos, configuraciones, tokens, preferencias ni datos personalizados.
- Usar escritura atómica y mantener una cola de cambios local persistente cuando exista edición sin conexión.
- Prever exportación e importación de respaldo si el proyecto almacena datos importantes.
- Evidencia: claves de almacenamiento, rutas de datos y prueba de que sobreviven al reinicio o actualización.

## 16. Sincronización fiable cuando el proyecto la incluye

- **Aplicabilidad:** solo Kalen (1), Astronium (7) y SOLES (8) tienen sincronización y deben cumplir este punto y el 17. CopyMaster (2), Descargador Universal (3), PDF-Shrink (4), Lumen PDF (5) y Fake Impostor (6) se registran como **No aplica**: no deben inventar sincronización ni sumar ni dividir en el total.
- Definir la resolución de conflictos: en un modelo LWW, gana `updated` mayor; a igual timestamp se desempata de forma determinista; los borrados viajan como tombstones.
- Toda escritura debe ser idempotente y el servidor debe devolver el estado canónico.
- Usar ETag y GET condicional para no descargar lo que no cambió.
- La cola de salida debe conservar altas, ediciones y borrados aunque no haya red. Una edición hecha durante un envío no puede perderse.
- El emparejamiento debe rotar el pase tras un uso exitoso, proteger el token y limitar CORS a los orígenes necesarios.
- El estado visible de conexión debe agregar el estado de todos los dominios, no depender de una prueba vieja.

## 17. Control de cambios entrantes y notificaciones

- **Aplicabilidad:** solo se exige cuando el proyecto tiene sincronización (Kalen, Astronium y SOLES). En los demás se registra **No aplica**.
- Debe existir una política visible en Ajustes: guardar automáticamente, preguntar por notificaciones o desactivar cambios entrantes.
- Desactivar cambios entrantes no debe detener el envío de cambios locales ni el sondeo.
- En modo preguntar, cada cambio remoto se presenta como solicitud con **Guardar** y **Descartar**. Descartar una versión no debe resucitarla en cada sondeo.
- Las notificaciones del sistema se piden con permiso y solo cuando la app no está visible; dentro de la app se usa el centro de notificaciones.
- El contador de pendientes debe verse en la navegación y los estados vacíos deben explicar qué hacer.

## 18. Autoarranque y segundo plano con límites honestos

- El inicio automático debe ser opcional y estar en Ajustes, desactivado por defecto.
- En escritorio se usa la bandeja del sistema y una ventana oculta si el usuario lo pide; el cierre debe ser limpio y no dejar procesos huérdanos.
- En Android se usa un servicio en primer plano y un receptor de arranque cuando el proyecto lo necesite.
- Documentar que el fabricante puede bloquear el arranque y que el ahorro de batería puede detener el servicio. No prometer nube ni disponibilidad permanente que no exista.

## 19. Interfaz usable, accesible y coherente

- Los modales se montan en un portal por encima de la navegación, respetan áreas seguras y no dejan scroll de fondo.
- Los controles táctiles deben medir al menos 40–44 píxeles de alto y tener nombre accesible. Los iconos y botones deben funcionar con teclado o foco visible cuando la plataforma lo permita.
- Si hay rejilla de horario, mostrar asignatura, hora, docente, teoría, práctica y nota según el espacio disponible; mantener legible el texto y permitir desplazamiento cuando no quepan todas las columnas.
- Si hay selector de color, incluir rueda cromática con punto arrastrable, código hexadecimal editable con validación y paleta personalizada persistente.
- Las acciones deben existir solo en las plataformas donde tienen sentido. No mostrar botones que abran apps inexistentes.
- Revisar el resultado con capturas reales antes de publicar.

## 20. Código legible y convenciones seguras

- No añadir comentarios que repitan lo que dice la línea; reservarlos para decisiones no obvias.
- Preferir funciones pequeñas, nombres claros, datos tipados y efectos externos fuera de los actualizadores de estado.
- Las fechas de día se manejan con claves locales `YYYY-MM-DD`, evitando `toISOString` para ellas.
- Interfaz en el idioma del producto e identificadores de código consistentes.
- No mezclar logs de depuración ni mensajes de prueba en la versión publicada.

## 21. Pruebas reales y documentación honesta

- Pasar pruebas unitarias, de integración y de compilación del proyecto. Las pruebas de lógica no sustituyen la comprobación de la app empaquetada.
- Abrir el ejecutable o la release y revisar al menos las pantallas clave.
- Si no se probó en un dispositivo físico, emulador o sistema operativo concreto, decirlo en la documentación y en la entrega.
- Documentar los requisitos de compilación (lenguajes, SDK, herramientas) y los comandos en un bloque copiable.
- No afirmar que una función nativa funciona en todos los dispositivos si solo se compiló.

## 22. Cierre y publicación reproducible

1. Implementar el cambio y actualizar textos, documentación, pruebas y capturas afectadas.
2. Pasar pruebas y compilar el frontend o la interfaz.
3. Sincronizar y compilar la app móvil cuando haya cambios web o Android.
4. Empaquetar escritorio con el frontend y el backend ya compilados y con las dependencias de producción presentes.
5. Copiar los artefactos a la carpeta de entrega, actualizar metadatos del actualizador, APK y sumas de verificación; comprobar los hashes.
6. Hacer commits temáticos con Conventional Commits y cuerpo útil.
7. Subir la rama y la etiqueta de versión; crear o reemplazar la release pública con todos sus activos y el cuerpo actualizado.
8. Consultar la release por API para confirmar etiqueta, commit, nombres, tamaños y hashes.
9. Cerrar procesos de prueba, borrar credenciales temporales y revisar que el árbol quede limpio.
10. Entregar un resumen en español con lo cambiado, pruebas realizadas, artefactos publicados y limitaciones.

---

## Apéndice: plantilla breve de apoyo para el README

Va como última sección. Ko-fi es el enlace principal; el QR de Yape se ofrece como enlace compacto y opcional. La imagen se muestra solo si el proyecto decide incluirla, con un tamaño discreto.

```markdown
## Apoyo

Este proyecto es libre y no comercial. Si te sirve, puedes apoyar su desarrollo en [Ko-fi](https://ko-fi.com/eddydktslorp) o con [Yape (QR)](https://raw.githubusercontent.com/eddydktslorp/SOLES/main/brand/apoyo_qr.png).
```

Referencias: [Ko-fi](https://ko-fi.com/eddydktslorp) · [QR de apoyo (Yape)](https://raw.githubusercontent.com/eddydktslorp/SOLES/main/brand/apoyo_qr.png) · [imagen local](assets/apoyo_qr.png).
