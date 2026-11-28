# Cuadros Abigail — tienda directa

Tienda online de Cuadros Abigail. Las compras se realizan directamente en el sitio mediante Mercado Pago Checkout Pro, utilizando la Orders API recomendada. Mercado Libre será fuente de catálogo, no destino de compra.

## Arquitectura
- Next.js en Vercel.
- Supabase/PostgreSQL para catálogo, integraciones y pedidos.
- Mercado Libre API con OAuth para importar publicaciones activas.
- Mercado Pago Checkout Pro Orders API para cobrar pedidos.
- Webhook firmado de Mercado Pago para verificar el estado real de las órdenes.
- AWS S3 se incorporará para almacenar fotografías propias después de validar la importación.

## Flujo de compra
1. El comprador agrega productos al carrito y captura datos de entrega.
2. El servidor vuelve a consultar precios y disponibilidad en Supabase; nunca confía en precios del navegador.
3. Se registra el pedido pendiente.
4. Se crea una order de Checkout Pro con X-Idempotency-Key y referencia externa.
5. El comprador paga en el checkout seguro de Mercado Pago.
6. El webhook verifica la firma, consulta la order directamente y compara importe/moneda antes de marcar el pedido como pagado.

## Configuración
1. Crear el proyecto Supabase y ejecutar supabase/schema.sql y supabase/orders.sql.
2. Configurar variables de entorno de .env.example en Vercel.
3. Crear la aplicación de Mercado Pago y configurar MP_ACCESS_TOKEN.
4. Configurar Webhooks con el evento Order (Mercado Pago) y copiar la firma secreta a MP_WEBHOOK_SECRET.
5. Crear la aplicación de Mercado Libre Developers y completar OAuth.
6. Ejecutar importación de prueba y compras de prueba antes de activar producción.

## Seguridad y pendientes
- Los secretos solo se utilizan en el servidor.
- El carrito del navegador no determina precios; el servidor obtiene importes del catálogo.
- Pedidos y domicilios no tienen acceso público en Supabase.
- El estado de pago se confirma únicamente mediante webhook firmado y consulta server-to-server.
- El envío se muestra como gratuito; confirmar cobertura logística nacional antes de habilitar pagos reales.
- Antes de producción, agregar autenticación de administrador, panel de pedidos, correos transaccionales, términos, aviso de privacidad y políticas de envío/devolución.
- No conectar el dominio principal hasta completar pruebas integrales.
