import Link from "next/link";
export default async function OrderResult({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams, approved = status === "success", pending = status === "pending";
  return <main className="flex min-h-screen items-center justify-center bg-[#faf9f6] px-5 py-16 text-center"><div className="max-w-lg border border-[#e5dfd5] bg-white p-10 shadow-sm">
    <p className="text-xs font-bold uppercase tracking-[.25em] text-[#9a7445]">Cuadros Abigail</p>
    <h1 className="mt-5 font-serif text-4xl text-[#202b3b]">{approved ? "Gracias por tu compra" : pending ? "Tu pago está pendiente" : "No se completó el pago"}</h1>
    <p className="mt-4 text-sm leading-7 text-[#777066]">{approved ? "Mercado Pago reportó que tu pago fue aprobado. Estamos verificando la confirmación para preparar tu pedido." : pending ? "Tu operación está en proceso. En cuanto Mercado Pago confirme el pago, actualizaremos el estado de tu pedido." : "Puedes intentar nuevamente o escribirnos por WhatsApp para recibir ayuda."}</p>
    <Link href="/" className="mt-8 inline-flex rounded-full bg-[#202b3b] px-7 py-3 text-sm font-semibold text-white">Volver a la tienda</Link>
  </div></main>;
}
