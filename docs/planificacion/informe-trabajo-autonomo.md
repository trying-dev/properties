# Informe de trabajo autónomo

## Sesión del 2026-12-07

Todo en local sobre SQLite. Sin commits y sin tocar Turso.

### Resumen

Se cerraron los cuatro pendientes de producto del informe anterior y la auditoría de acciones del servidor. La subida real de archivos quedó conectada a la interfaz, el inquilino ve y responde los comentarios por sección, el super administrador opera todos los módulos y se endurecieron varias acciones expuestas. Las pruebas de navegador pasan de 55 a 98 escenarios.

### Cobertura nueva de navegador

| Archivo | Qué recorre |
|---|---|
| e2e/meters.spec.ts | medidor de zona común, dos lecturas con consumo calculado, desactivar |
| e2e/security.spec.ts | extintor con próxima recarga, aviso de días, desactivar, eliminar |
| e2e/property-tax.spec.ts | predial con fecha límite, validación de valor, marcar pagado, eliminar |
| e2e/insurance.spec.ts | póliza que vence pronto, aparición en alertas, marcar vencida, eliminar |
| e2e/alerts.spec.ts | cinco fuentes en orden de urgencia, textos en español, cron que avisa una sola vez |
| e2e/cases.spec.ts | PQRS apagado por defecto, habilitar en reglas, radicar, reportar desde la unidad, responder, ver respuesta |
| e2e/attachments.spec.ts | comprobante privado, documento legal privado, permisos de lectura, borrado del archivo, foto pública por unidad |
| e2e/admin-scope.spec.ts | el super administrador ve los siete módulos de operación y las alertas |
| e2e/application.spec.ts | se amplió con la respuesta del inquilino al comentario y su vuelta a evaluación |

Playwright se había actualizado sin su navegador. Se instaló con `pnpm exec playwright install chromium`.

### Archivos subidos de verdad

- El comprobante de pago se sube al almacenamiento en `private/payments/<pago>/` y deja de guardarse en base64. Límite de 10 MB, el mismo del almacenamiento.
- Los documentos legales se suben a `private/documents/<propiedad>/`. El enlace https externo sigue disponible como alternativa. Eliminar el documento borra su archivo.
- Las fotos por unidad se suben desde el detalle de la unidad del administrador y encabezan la galería pública.
- La ruta /api/files ahora decide quién lee cada archivo privado. Un comprobante lo leen el inquilino del contrato y quien administra la propiedad. Un documento lo leen quien administra la propiedad y sus dueños activos. Otros archivos privados, quien los subió o un super administrador. Regla en `src/lib/storage/fileAccess.ts`.
- `/api/uploads` recibe `purpose` (`payment-proof` o `property-document`) y valida que quien sube tenga relación con el pago o la propiedad.

### Comentarios por sección para el inquilino

La solicitud del inquilino muestra los comentarios de la administración por sección y por documento, con un campo para responder cada uno. Al responder todos, la solicitud vuelve a evaluación. El administrador ve la respuesta en su revisión. Componente `src/app/dashboard/tenant/processes/_/AdminFeedbackSection.tsx`.

Se corrigió además el aviso de novedades. Si aparecía estando ya en "Mis procesos", el botón "Revisar solicitud" cambiaba la URL sin abrir el detalle.

### Alcance del super administrador

Decisión tomada para mantener una sola regla. Mantenimiento, inspecciones, medidores, seguridad, documentos, predial, pólizas, cartera y alertas usan ahora `propertyAccessFilter`, igual que pagos, facturas y liquidaciones. El super administrador ve y opera todas las propiedades. El administrador común sigue limitado a las que gestiona. Revertirlo es cambiar esa función.

### Seguridad

- `proofUrl` y `fileUrl` aceptaban cualquier texto y luego se pintaban como enlace en el panel del administrador. Un enlace `javascript:` habría sido un XSS. Ahora solo se aceptan archivos de la carpeta privada del propio registro o enlaces https (`src/lib/storage/attachmentLinks.ts`).
- La página pública de la unidad pedía la unidad con contratos, pagos e inquilinos. Los componentes de cliente solo recibían el id, así que el HTML no lo exponía, pero la acción devolvía todo. Ahora la consulta pública trae solo la unidad y su propiedad, y el detalle completo exige administrar la propiedad.
- Funciones internas exportadas desde archivos `'use server'` quedaban como endpoints. Next 16 oculta los identificadores de acciones que ningún componente de cliente importa, y ninguna se importaba, así que el riesgo era latente. Se quitó el export de `updateUserRegistrationToken`, `initializeContract` y `getProcessDetails`. Se eliminaron cuatro consultas sin uso (`getUnitInspections`, `getInspection`, `getUnitMaintenances`, `getPropertyTaxes`). El aviso del sistema pasó a `src/lib/notifications/systemNotification.ts`.
- El envío de correos al codeudor no verificaba sesión. Ahora exige ser el inquilino de la solicitud o un administrador. La confirmación rechaza tokens vacíos y conserva la primera fecha de confirmación.
- Revisados sin cambios. El token de registro usa 32 bytes aleatorios, vence a las 24 horas y se borra al usarse. Todas las rutas /api tienen verificación.

### Otros arreglos

- Las alertas y sus notificaciones mostraban códigos internos (EXTINGUISHER, TRADITION_CERT). Ahora dicen Extintor, Certificado de tradición y similares.
- Dos llamadas a `Date.now` dentro del render de la página pública de unidad, marcadas como error por lint.

### Comprobaciones

| Comando | Resultado |
|---|---|
| pnpm db:check:storage | 21 de 21 (8 nuevas sobre enlaces de adjuntos) |
| pnpm db:check:payments | 18 de 18 |
| pnpm db:check:invoices | 21 de 21 |
| pnpm db:check:closure | 9 de 9 |
| pnpm db:check:phases | 10 de 13 sobre la base local. Los 3 fallos son de datos. La base local tiene costos y liquidación de octubre y el chequeo busca el mes en curso. Se resuelve sembrando de nuevo, lo que borra los datos locales |
| pnpm test:e2e | 98 de 98 en la segunda corrida completa. La primera tuvo dos fallos de las pruebas, ya corregidos. Facturas tenía fija la fecha 17/9/2026 y el seed la calcula 40 días antes de hoy. Contrato hacía clic antes de que la lista hidratara y ahora reintenta |

### Pendiente

1. Investigación comparativa en internet (plataformas de arriendo, Wompi, facturación electrónica, almacenamiento).
2. Aplicar los modelos nuevos en Turso con `pnpm db:prod:push` cuando se decida publicar.
3. Elegir proveedor real de pagos, facturación electrónica y almacenamiento. Los adaptadores simulados ya tienen la interfaz.
4. Sembrar de nuevo la base local si se quiere `db:check:phases` en verde.

---

## Sesión del 2026-10-27

Todo se hizo en local sobre SQLite. No se tocó Turso, no se hicieron commits y todo está en el árbol de trabajo.

## Resumen

Quedaron montadas tres infraestructuras con proveedores simulados, cada una con su script de comprobación de punta a punta, y se corrigieron dos fallas de seguridad encontradas en la revisión. Las pruebas de navegador (Playwright) quedaron funcionando con 55 escenarios. Faltan la investigación comparativa en internet y el resto de la auditoría.

## Comprobaciones disponibles

| Comando | Qué cubre | Resultado |
|---|---|---|
| pnpm db:check:phases | 10 fases del roadmap y efectos cruzados | 13 de 13 |
| pnpm db:check:payments | pasarela simulada, webhook, idempotencia | 18 de 18 |
| pnpm db:check:invoices | facturas, consecutivo, nota crédito, factura electrónica | 21 de 21 |
| pnpm db:check:storage | subida, validación, borrado, rutas seguras | 13 de 13 |
| pnpm test:e2e | navegador real, base propia, todo simulado | 55 de 55, dos corridas seguidas |

## Pagos

Interfaz común de pasarela en src/lib/payments/gateway, con proveedor simulado y esqueleto de Wompi. El resultado simulado depende del monto (termina en 13 se rechaza, 17 queda pendiente, 19 expira). Webhook en /api/payments/webhook con firma HMAC, idempotencia por evento y validación de monto. El inquilino paga con PSE o tarjeta desde su pantalla de unidad. Nuevo modelo PaymentTransaction y método PSE.

Para pasar a Wompi se implementa src/lib/payments/gateway/wompi.ts y se define PAYMENT_PROVIDER=wompi con sus llaves.

## Facturas

Modelos Invoice, InvoiceLine e InvoiceCounter. Borrador, emisión con consecutivo (FAC-000001), factura electrónica simulada con CUFE, pago que cierra la factura, anulación con motivo y nota crédito (NC-000001). Pantalla en /dashboard/admin/invoices con documento imprimible por factura y tarjeta en el inicio del administrador.

Para un proveedor real de la DIAN se implementa la interfaz de src/lib/invoices/electronic.ts. Pendiente de decidir, el IVA aplicable según el tipo de inmueble (vivienda y local comercial se tratan distinto).

## Medios

Almacenamiento con proveedor local (carpeta storage, ignorada por git) y esqueleto de S3 o R2. Validación por tipo, tamaño y contenido real del archivo. Rutas /api/uploads (sube) y /api/files (sirve, lo privado exige sesión). Modelo MediaAsset para imágenes, video y documentos por propiedad o unidad.

Pendiente de integrar, los componentes de carga en el panel de administración, el uso de los medios subidos en la galería de la unidad y el reemplazo de las URL pegables de proofUrl y fileUrl por esta subida.

## Seguridad

Corregidas.
- confirmPaymentAction solo exigía sesión, ahora exige ser administrador de la propiedad del pago.
- Las acciones de liquidaciones a dueños no tenían ninguna verificación, cualquiera podía generarlas, marcarlas pagadas o leer montos. La lógica pasó a src/lib/payouts/service.ts y las acciones verifican el alcance del administrador.
- Los listados de pagos del administrador ahora se filtran por sus propiedades.

También corregidas, por no tener ninguna verificación de sesión.
- createAdmin permitía a cualquiera crear una cuenta de administrador. Ahora exige super administrador.
- gestion-de-inquilinos (listar, ver, crear, editar y deshabilitar inquilinos) exige administrador.
- confirmacion-de-inicio-de-proceso (crear el contrato) exige administrador.
- processes exige ser administrador o el inquilino dueño de la solicitud.
- occupancy.setUnitStatus exige administrar la propiedad de la unidad. Por la misma vía quedó protegida la reserva de unidades.
- Las guardas comunes viven en src/lib/accessGuards.ts.

Sin cambios, por diseño público. nuevo-proceso (consulta de unidades disponibles para la home), codeudor y registro-con-token (acceso por token con vencimiento). Conviene revisar que el token de registro y el del codeudor expiren y se invaliden tras usarse.

## Pendiente

1. Más escenarios de navegador para medidores, seguridad, documentos, predial, pólizas, alertas, el reporte de problemas del inquilino y el panel de PQRS.
2. Investigación comparativa en internet (plataformas de arriendo, Wompi, facturación electrónica, almacenamiento).
3. Revisión de las acciones de src/actions/admin, user y owner fuera de las ya corregidas, y de rendimiento de la home.
4. Aplicar los modelos nuevos en Turso con pnpm db:prod:push cuando se decida publicar, y pnpm db:prod:seed solo si se acepta reemplazar los datos.

## Pruebas de navegador

Corren con pnpm test:e2e (o pnpm test:e2e:ui para verlas). Levantan la app en el puerto 3100 con una base SQLite propia, e2e.db, que se recrea y siembra en cada corrida antes de iniciar el servidor. Nunca tocan Turso. Cubren acceso por rol, redirección sin sesión, rechazo de webhooks y archivos sin sesión, el recorrido de pago en línea con PSE hasta factura y nota crédito, la liquidación a dueños con el panel del dueño, la subida y borrado de archivos desde la interfaz, la pantalla /db-no-ready con dos bases sin preparar, la solicitud de arriendo del inquilino, la aprobación y el rechazo por el administrador, el contrato hasta su activación con firma en papel, la solicitud de correcciones con el aviso al inquilino, mantenimiento con su descuento en la liquidación, inspecciones (programar, completar, cancelar) y la cancelación automática de solicitudes sin definición a los 14 días con el cron.

Fallas del producto que las pruebas encontraron y quedaron corregidas.
- Una variable de entorno vacía (por ejemplo PAYMENT_PROVIDER=) se trataba como definida y bloqueaba el proveedor simulado.
- El proxy no conocía el rol owner. Un dueño iniciaba sesión y terminaba en la página de inicio sin poder abrir su panel.
- La página de liquidaciones del administrador fallaba por un export de tipo en el archivo de acciones.
- El borrado de medios fallaba por un filtro de acceso mal armado.
- Los inquilinos de las solicitudes de demostración no tenían cuenta de credenciales y no podían iniciar sesión.
- getUserAfterLogin devolvía los datos de cualquier correo sin sesión, y updateTenantProfile permitía cambiar el perfil de cualquier inquilino.

Hallazgos adicionales de la última ronda.
- El cron de alertas y el de pagos quedaban abiertos a cualquiera si CRON_SECRET no estaba definido. Ahora sin secreto solo responden fuera de producción.
- Las páginas de mantenimiento, inspecciones, medidores, seguridad, documentos, predial, pólizas y liquidaciones podían pisar la propiedad o unidad elegida con la primera de la lista al terminar de cargar. Corregido con una actualización funcional del estado.

Pendientes de producto, no corregidos.
- Los módulos de operación (mantenimiento, inspecciones y similares) solo muestran propiedades que el administrador gestiona de forma directa. Un super administrador que no la gestiona no ve nada, a diferencia de pagos, facturas y liquidaciones. Conviene decidir si debe ver todo.
- Cuando el administrador pide correcciones, el inquilino ve el mensaje general pero no los comentarios que se escribieron sobre cada sección o documento.

Detalle técnico útil. La caché de datos de Next vive dentro de la carpeta de compilación y sobrevive entre corridas, así que la preparación de la base de pruebas la limpia. De lo contrario aparecen unidades con identificadores de un seed anterior.
