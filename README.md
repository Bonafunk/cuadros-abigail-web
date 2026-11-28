# Cuadros Abigail — tienda directa

Tienda online de Cuadros Abigail. Las compras se realizan directamente en el sitio mediante Mercado Pago Checkout Pro. Mercado Libre se utiliza como fuente de catálogo, no como destino de compra.

## Arquitectura
- Next.js en Vercel.
- Supabase/PostgreSQL para catálogo, integraciones y pedidos.
- Mercado Libre API con OAuth para importar publicaciones activas.
- Mercado Pago Checkout Pro para cobrar pedidos.
- Webhook firmado de Mercado Pago para verificar el estado real de los pagos.
- AWS S3 se incorporará para almacenar fotografías propias después de validar el flujo de importación.

## Flujo de compra
1. El comprador agrega productos al carrito.
2. Captura sus datos y dirección de entrega.
3. El servidor vuelve a consultar los precios y disponibilidad en Supabase; nunca confía en precios enviados por el navegador.
4. Se registra el pedido pendiente.
5. Se crea una preferencia de Checkout Pro con envío gratis y referencia externa del pedido.
6. El comprador paga en Mercado Pago.
7. El webhook verifica la firma, consulta el pago directamente con Mercado Pago y compara monto/moneda antes de actualizar el pedido.

## Configuración
1. Crear el proyecto Supabase y ejecutar los archivos SQL de schema y pedidos.
2. Configurar las variables de entorno de .env.example en Vercel.
3. Crear la aplicación de Mercado Pago y configurar MP_ACCESS_TOKEN.
4. Configurar Webhooks para el evento de pagos y copiar la firma secreta a MP_WEBHOOK_SECRET.
5. Crear la aplicación de Mercado Libre Developers y completar OAuth.
6. Ejecutar importación de prueba, revisar catálogo y validar compras de prueba antes de activar producción.

## Seguridad y pendientes
- Los secretos solo se utilizan en el servidor.
- El carrito del navegador no determina precios; el servidor obtiene los importes del catálogo.
- Los pedidos y domicilios no tienen acceso público en Supabase.
- No marcar un pedido como pagado por el retorno del navegador: solo el webhook verificado puede hacerlo.
- El envío se muestra como gratuito; confirmar la cobertura logística nacional antes de habilitar pagos reales.
- Antes de producción, agregar autenticación de administrador, panel de pedidos, correos transaccionales, términos, aviso de privacidad y políticas de envío/devolución.
- El dominio principal no debe apuntar a esta versión hasta completar pruebas integrales.
