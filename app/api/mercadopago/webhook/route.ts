import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
function validSignature(signature: string, requestId: string, dataId: string, secret: string) {
  const parts = Object.fromEntries(signature.split(",").map(part => { const [key, value] = part.trim().split("="); return [key, value]; }));
  if (!parts.ts || !parts.v1 || !requestId || !dataId) return false;
  const manifest = "id:" + dataId.toLowerCase() + ";request-id:" + requestId + ";ts:" + parts.ts + ";";
  const expected = createHmac("sha256", secret).update(manifest).digest("hex"), received = String(parts.v1);
  return received.length === expected.length && timingSafeEqual(Buffer.from(received), Buffer.from(expected));
}
export async function POST(request: NextRequest) {
  const secret = process.env.MP_WEBHOOK_SECRET, accessToken = process.env.MP_ACCESS_TOKEN;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL, serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const dataId = request.nextUrl.searchParams.get("data.id") || "", requestId = request.headers.get("x-request-id") || "", signature = request.headers.get("x-signature") || "";
  if (!secret || !accessToken || !supabaseUrl || !serviceKey) return NextResponse.json({ error: "Webhook no configurado." }, { status: 503 });
  if (!validSignature(signature, requestId, dataId, secret)) return NextResponse.json({ error: "Firma inválida." }, { status: 401 });
  try {
    const response = await fetch("https://api.mercadopago.com/v1/payments/" + encodeURIComponent(dataId), { headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" });
    if (!response.ok) return NextResponse.json({ error: "No fue posible verificar el pago." }, { status: 502 });
    const payment = await response.json(), orderId = String(payment.external_reference || "");
    if (!orderId || !payment.id) return NextResponse.json({ received: true });
    const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { data: order, error } = await supabase.from("store_orders").select("id,total,currency").eq("id", orderId).single();
    if (error || !order) return NextResponse.json({ received: true });
    const amountMatches = Math.abs(Number(payment.transaction_amount) - Number(order.total)) < 0.01;
    const currencyMatches = payment.currency_id === order.currency;
    const status = amountMatches && currencyMatches ? String(payment.status || "pending") : "review_required";
    await supabase.from("store_orders").update({ status, mp_payment_id: String(payment.id), mp_payment_status_detail: String(payment.status_detail || ""), paid_at: status === "approved" ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id", orderId);
    return NextResponse.json({ received: true });
  } catch (error) { console.error("Mercado Pago webhook error", error); return NextResponse.json({ error: "Error al procesar la notificación." }, { status: 500 }); }
}
