import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
export const runtime = "nodejs";
type CheckoutItem = { item_id: string; quantity: number };
function clean(value: unknown, max = 120) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }

export async function POST(request: NextRequest) {
  const accessToken = process.env.MP_ACCESS_TOKEN, siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL, serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!accessToken || !siteUrl || !supabaseUrl || !serviceKey) return NextResponse.json({ error: "La tienda aún está terminando la configuración de pagos. Escríbenos por WhatsApp para recibir ayuda." }, { status: 503 });
  try {
    const body = await request.json();
    const items = body.items as CheckoutItem[], customer = body.customer, address = body.address;
    if (!Array.isArray(items) || items.length < 1 || items.length > 30 || !customer || !address) return NextResponse.json({ error: "El carrito o los datos de envío no son válidos." }, { status: 400 });
    const buyer = { name: clean(customer.name, 100), email: clean(customer.email, 150).toLowerCase(), phone: clean(customer.phone, 20) };
    const shipping = { street: clean(address.street, 120), number: clean(address.number, 20), neighborhood: clean(address.neighborhood, 100), zip: clean(address.zip, 5), city: clean(address.city, 100), state: clean(address.state, 100), country: "México" };
    if (!buyer.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyer.email) || !buyer.phone || !shipping.street || !shipping.number || !shipping.neighborhood || !/^\d{5}$/.test(shipping.zip) || !shipping.city || !shipping.state) return NextResponse.json({ error: "Revisa los datos de contacto y la dirección de entrega." }, { status: 400 });

    const quantities = new Map<string, number>();
    for (const item of items) {
      if (!item || typeof item.item_id !== "string" || !/^[A-Z0-9-]{3,30}$/i.test(item.item_id) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10) return NextResponse.json({ error: "Hay un producto o cantidad no válida en el carrito." }, { status: 400 });
      quantities.set(item.item_id, (quantities.get(item.item_id) || 0) + item.quantity);
    }
    if ([...quantities.values()].some(q => q > 10)) return NextResponse.json({ error: "La cantidad máxima por producto es 10." }, { status: 400 });

    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const ids = [...quantities.keys()];
    const { data: products, error } = await supabase.from("catalog_products").select("item_id,title,price,currency_id,thumbnail,is_active,is_hidden").in("item_id", ids).eq("is_active", true).eq("is_hidden", false);
    if (error || !products || products.length !== ids.length) return NextResponse.json({ error: "Uno o más cuadros ya no están disponibles. Actualiza tu carrito." }, { status: 409 });

    const orderItems = products.map(p => ({ item_id: p.item_id, title: p.title, quantity: quantities.get(p.item_id) || 1, unit_price: Number(p.price), currency_id: p.currency_id || "MXN", thumbnail: p.thumbnail }));
    if (orderItems.some(p => !Number.isFinite(p.unit_price) || p.unit_price <= 0 || p.currency_id !== "MXN")) return NextResponse.json({ error: "Hay un precio o moneda que requiere revisión. Contáctanos para ayudarte." }, { status: 409 });
    const total = Number(orderItems.reduce((sum, p) => sum + p.unit_price * p.quantity, 0).toFixed(2));
    const orderId = randomUUID();
    const { error: insertError } = await supabase.from("store_orders").insert({ id: orderId, status: "pending", buyer_name: buyer.name, buyer_email: buyer.email, buyer_phone: buyer.phone, shipping_address: shipping, items: orderItems, subtotal: total, shipping_cost: 0, total, currency: "MXN" });
    if (insertError) { console.error("Order insert failed", insertError.message); return NextResponse.json({ error: "No pudimos registrar tu pedido. Intenta nuevamente." }, { status: 500 }); }

    const nameParts = buyer.name.split(/\s+/);
    const firstName = nameParts.shift() || buyer.name;
    const lastName = nameParts.join(" ") || firstName;
    const orderBody = {
      type: "online",
      processing_mode: "manual",
      capture_mode: "automatic_async",
      total_amount: total.toFixed(2),
      external_reference: orderId,
      payer: {
        email: buyer.email,
        first_name: firstName,
        last_name: lastName,
        phone: { number: buyer.phone },
        address: { zip_code: shipping.zip, street_name: shipping.street, street_number: shipping.number, neighborhood: shipping.neighborhood, city: shipping.city, state: shipping.state }
      },
      items: orderItems.map(p => ({ external_code: p.item_id, title: p.title.slice(0, 250), quantity: p.quantity, unit_price: p.unit_price.toFixed(2), description: "Cuadro decorativo Cuadros Abigail" })),
      config: { online: {
        success_url: siteUrl + "/pedido/resultado?status=success",
        failure_url: siteUrl + "/pedido/resultado?status=failure",
        pending_url: siteUrl + "/pedido/resultado?status=pending",
        auto_return: "approved"
      } }
    };
    const mpResponse = await fetch("https://api.mercadopago.com/v1/orders", {
      method: "POST",
      headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json", "X-Idempotency-Key": orderId },
      body: JSON.stringify(orderBody),
      cache: "no-store"
    });
    const mpOrder = await mpResponse.json();
    if (!mpResponse.ok || !mpOrder.checkout_url || !mpOrder.id) {
      await supabase.from("store_orders").update({ status: "checkout_error" }).eq("id", orderId);
      console.error("Mercado Pago order error", mpOrder);
      return NextResponse.json({ error: "Mercado Pago no pudo iniciar el pago. Revisa la configuración de la cuenta e intenta de nuevo." }, { status: 502 });
    }
    await supabase.from("store_orders").update({ mp_order_id: mpOrder.id }).eq("id", orderId);
    return NextResponse.json({ checkoutUrl: mpOrder.checkout_url, orderId });
  } catch (error) { console.error("Checkout error", error); return NextResponse.json({ error: "Ocurrió un error al preparar tu compra." }, { status: 500 }); }
}
