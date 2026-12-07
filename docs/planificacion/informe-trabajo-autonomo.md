# Informe de trabajo autónomo

Fecha 2026-10-27. Todo se hizo en local sobre SQLite. No se tocó Turso, no se hicieron commits y todo está en el árbol de trabajo.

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
