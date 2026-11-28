"use client";
import { useEffect, useMemo, useState } from "react";

type Product = { item_id: string; title: string; price: number; currency_id: string; thumbnail: string | null; pictures?: string[] | null; category_id?: string | null };
type CartItem = Product & { quantity: number };
const money = (v: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(v);
const categories = ["Todos", "Religiosos", "Paisajes", "Arte moderno", "Sets 3 Pack y 5 Pack"];
function matchesCategory(p: Product, c: string) {
  if (c === "Todos") return true;
  const t = p.title.toLowerCase();
  if (c === "Religiosos") return /virgen|cristo|jes[uú]s|san |santa |arc[aá]ngel|[aá]ngel|orisha|buda|religios|guadalupe/.test(t);
  if (c === "Paisajes") return /paisaje|playa|mar |monta[nñ]a|bosque|naturaleza|flor|lago/.test(t);
  if (c === "Sets 3 Pack y 5 Pack") return /3 pack|5 pack|tr[ií]ptico|juego de 3|juego de 5/.test(t);
  return /abstract|moderno|minimal|geom[eé]tric|decorativo/.test(t);
}

export default function Storefront({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todos");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", street: "", number: "", neighborhood: "", zip: "", city: "", state: "" });

  useEffect(() => { try { const saved = localStorage.getItem("cuadros-abigail-cart"); if (saved) setCart(JSON.parse(saved) as CartItem[]); } catch {} finally { setCartReady(true); } }, []);
  useEffect(() => { if (cartReady) localStorage.setItem("cuadros-abigail-cart", JSON.stringify(cart)); }, [cart, cartReady]);

  const visibleProducts = useMemo(() => products.filter(p => p.title.toLowerCase().includes(query.toLowerCase().trim()) && matchesCategory(p, category)), [products, query, category]);
  const cartCount = cart.reduce((s, p) => s + p.quantity, 0);
  const total = cart.reduce((s, p) => s + p.price * p.quantity, 0);

  function addToCart(product: Product) {
    setCart(current => {
      const existing = current.find(p => p.item_id === product.item_id);
      return existing ? current.map(p => p.item_id === product.item_id ? { ...p, quantity: Math.min(p.quantity + 1, 10) } : p) : [...current, { ...product, quantity: 1 }];
    });
    setNotice("Producto agregado a tu carrito");
    window.setTimeout(() => setNotice(""), 2400);
  }
  function updateQuantity(id: string, quantity: number) {
    setCart(current => quantity <= 0 ? current.filter(p => p.item_id !== id) : current.map(p => p.item_id === id ? { ...p, quantity: Math.min(quantity, 10) } : p));
  }
  async function startPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
        items: cart.map(p => ({ item_id: p.item_id, quantity: p.quantity })),
        customer: { name: form.name, email: form.email, phone: form.phone },
        address: { street: form.street, number: form.number, neighborhood: form.neighborhood, zip: form.zip, city: form.city, state: form.state, country: "México" }
      }) });
      const result = await response.json();
      if (!response.ok || !result.checkoutUrl) throw new Error(result.error || "No fue posible iniciar el pago. Intenta nuevamente.");
      window.location.assign(result.checkoutUrl);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Ocurrió un error al preparar tu compra."); setBusy(false); }
  }

  const fieldClass = "mt-1.5 w-full rounded-lg border border-[#ded8ce] bg-white px-3 py-3 text-sm outline-none focus:border-[#b18a56]";
  return <main className="min-h-screen bg-[#faf9f6] text-[#25231f]">
    <div className="bg-[#202b3b] px-4 py-2 text-center text-xs font-medium tracking-wide text-white sm:text-sm">ENVÍO GRATIS A TODO MÉXICO · FABRICACIÓN MEXICANA DESDE 2011</div>
    <header className="sticky top-0 z-30 border-b border-black/5 bg-[#faf9f6]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 lg:px-8">
        <a href="#" className="leading-none"><span className="block text-xl font-semibold tracking-[.16em] text-[#202b3b] sm:text-2xl">CUADROS ABIGAIL</span><span className="mt-1 block text-[9px] tracking-[.34em] text-[#9a7445]">ARTE PARA TUS ESPACIOS</span></a>
        <nav className="hidden items-center gap-8 text-sm text-[#5f5b54] md:flex"><a href="#catalogo">Catálogo</a><a href="#nosotros">Nosotros</a><a href="#mayoreo">Proyectos y mayoreo</a><a href="#contacto">Contacto</a></nav>
        <button onClick={() => setCartOpen(true)} className="relative flex items-center gap-2 rounded-full border border-[#202b3b]/15 px-4 py-2.5 text-sm font-semibold text-[#202b3b] transition hover:bg-[#202b3b] hover:text-white"><span>♧</span><span className="hidden sm:inline">Mi carrito</span><span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#b18a56] px-1 text-[10px] text-white">{cartCount}</span></button>
      </div>
    </header>

    <section className="relative isolate overflow-hidden bg-[#eae6de]">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_42%,rgba(177,138,86,.23),transparent_42%),linear-gradient(110deg,#f2efe8_0%,#e7e1d6_100%)]" />
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="mb-5 text-[11px] font-bold uppercase tracking-[.28em] text-[#9a7445]">Diseño · Calidad · Fabricación propia</p>
          <h1 className="font-serif text-5xl leading-[1.08] tracking-tight text-[#202b3b] sm:text-6xl lg:text-7xl">Dale vida a tus paredes.</h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-[#625e57] sm:text-lg">Cuadros decorativos impresos en alta resolución, laminados para proteger su imagen y montados sobre bastidores de madera. Encuentra el arte que transforma tus espacios.</p>
          <div className="mt-9 flex flex-wrap gap-3"><a href="#catalogo" className="rounded-full bg-[#202b3b] px-7 py-4 text-sm font-semibold text-white shadow-lg transition hover:bg-[#34445b]">Explorar colección →</a><a href="https://wa.me/525515911166?text=Hola%2C%20quiero%20informaci%C3%B3n%20sobre%20sus%20cuadros" target="_blank" rel="noreferrer" className="rounded-full border border-[#202b3b]/25 px-7 py-4 text-sm font-semibold text-[#202b3b] hover:bg-white/60">Asesoría por WhatsApp</a></div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-xs font-medium text-[#625e57]"><span>✓ Envíos gratis a México</span><span>✓ Compra segura</span><span>✓ Atención personalizada</span></div>
        </div>
        <div className="relative mx-auto w-full max-w-[560px]">
          <div className="absolute -right-5 -top-5 h-32 w-32 rounded-full bg-[#c5aa80]/30 blur-2xl" />
          <div className="relative grid grid-cols-[1.15fr_.85fr] items-center gap-3 sm:gap-5">
            <div className="aspect-[4/5] bg-[#d5cec1] p-3 shadow-2xl sm:p-4"><div className="flex h-full items-center justify-center border-[7px] border-[#282c30] bg-[linear-gradient(155deg,#c7d0cb,#73877f_48%,#263d3d)] p-4 shadow-inner sm:border-[10px]"><div className="flex h-full w-full flex-col items-center justify-center border border-white/35 bg-[radial-gradient(ellipse_at_50%_35%,rgba(245,226,181,.55),transparent_42%)] text-center text-white"><span className="font-serif text-5xl sm:text-7xl">✺</span><span className="mt-3 text-[9px] tracking-[.3em] sm:text-xs">ARTE QUE INSPIRA</span></div></div></div>
            <div className="space-y-3 pt-12 sm:space-y-5"><div className="aspect-[4/5] bg-[#d9d2c7] p-2 shadow-xl sm:p-3"><div className="flex h-full items-center justify-center border-[6px] border-[#252a30] bg-[linear-gradient(145deg,#d9b77f,#9c704e_48%,#394b4b)] text-5xl text-white sm:border-[8px] sm:text-6xl">❋</div></div><div className="bg-white/75 p-4 shadow-lg backdrop-blur"><p className="text-[9px] font-bold uppercase tracking-[.22em] text-[#9a7445]">Cuadros Abigail</p><p className="mt-1 font-serif text-lg text-[#202b3b] sm:text-xl">Hechos para quedarse.</p></div></div>
          </div>
          <p className="mt-4 text-center text-[10px] tracking-wide text-[#777066]">Ambientación ilustrativa. Los diseños disponibles se muestran en el catálogo.</p>
        </div>
      </div>
    </section>

    <section className="border-y border-[#e8e3da] bg-white"><div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-5 py-6 text-center sm:grid-cols-4 lg:px-8">
      <div><p className="font-serif text-2xl text-[#202b3b]">2011</p><p className="mt-1 text-[10px] uppercase tracking-[.15em] text-[#777066]">Desde entonces</p></div><div><p className="font-serif text-2xl text-[#202b3b]">Alta</p><p className="mt-1 text-[10px] uppercase tracking-[.15em] text-[#777066]">Resolución de impresión</p></div><div><p className="font-serif text-2xl text-[#202b3b]">100%</p><p className="mt-1 text-[10px] uppercase tracking-[.15em] text-[#777066]">Imagen laminada</p></div><div><p className="font-serif text-2xl text-[#202b3b]">México</p><p className="mt-1 text-[10px] uppercase tracking-[.15em] text-[#777066]">Envíos nacionales</p></div>
    </div></section>

    <section id="catalogo" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 lg:px-8 lg:py-20">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[.28em] text-[#9a7445]">Encuentra tu estilo</p><h2 className="mt-3 font-serif text-4xl text-[#202b3b] sm:text-5xl">Nuestro catálogo</h2><p className="mt-3 max-w-xl text-sm leading-6 text-[#777066]">Piezas seleccionadas para dar personalidad a cada rincón de tu hogar.</p></div>
        <div className="relative w-full md:max-w-xs"><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar cuadros..." className="w-full rounded-full border border-[#ded8ce] bg-white px-5 py-3.5 pr-11 text-sm outline-none focus:border-[#b18a56]" /><span className="absolute right-5 top-3.5 text-[#9a7445]">⌕</span></div></div>
      <div className="mt-8 flex gap-2 overflow-x-auto pb-2">{categories.map(item => <button key={item} onClick={() => setCategory(item)} className={"shrink-0 rounded-full px-5 py-2.5 text-xs font-semibold transition " + (category === item ? "bg-[#202b3b] text-white" : "border border-[#ded8ce] bg-white text-[#625e57] hover:border-[#b18a56]")}>{item}</button>)}</div>
      {visibleProducts.length ? <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">{visibleProducts.map(product => {
        const image = product.pictures?.[0] || product.thumbnail;
        return <article key={product.item_id} className="group overflow-hidden border border-[#eee9e1] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl">
          <div className="relative aspect-square overflow-hidden bg-[#f1eee8]">{image ? <img src={image.replace(/^http:/, "https:")} alt={product.title} loading="lazy" className="h-full w-full object-contain p-3 transition duration-500 group-hover:scale-[1.03]" /> : <div className="flex h-full items-center justify-center text-5xl text-[#c4b9a8]">▧</div>}<span className="absolute left-3 top-3 bg-white/90 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#74674f]">Envío gratis</span></div>
          <div className="p-3 sm:p-4"><h3 className="line-clamp-2 min-h-10 text-xs font-medium leading-5 text-[#393630] sm:text-sm">{product.title}</h3><p className="mt-3 text-lg font-semibold text-[#202b3b] sm:text-xl">{money(product.price)}</p><button onClick={() => addToCart(product)} className="mt-3 w-full rounded-full bg-[#202b3b] px-3 py-3 text-[11px] font-semibold text-white transition hover:bg-[#9a7445] sm:text-xs">Agregar al carrito</button></div>
        </article>;
      })}</div> : <div className="mt-8 border border-dashed border-[#d8d0c4] bg-white px-6 py-16 text-center"><span className="text-4xl text-[#b18a56]">✧</span><h3 className="mt-4 font-serif text-2xl text-[#202b3b]">{products.length ? "No encontramos resultados" : "Estamos preparando nuestra colección"}</h3><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#777066]">{products.length ? "Prueba con otra palabra o selecciona una categoría diferente." : "Muy pronto encontrarás aquí nuestros cuadros. Estamos preparando la importación de tus publicaciones activas para que puedas comprar directamente en esta tienda."}</p>{!products.length && <a href="https://wa.me/525515911166?text=Hola%2C%20quiero%20ver%20su%20cat%C3%A1logo%20de%20cuadros" target="_blank" rel="noreferrer" className="mt-6 inline-flex rounded-full bg-[#202b3b] px-6 py-3 text-xs font-semibold text-white">Solicitar catálogo por WhatsApp</a>}</div>}
    </section>

    <section id="nosotros" className="bg-[#ede9e1] px-5 py-16 lg:px-8"><div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-2 md:items-center"><div><p className="text-[10px] font-bold uppercase tracking-[.28em] text-[#9a7445]">Nuestra esencia</p><h2 className="mt-3 font-serif text-4xl leading-tight text-[#202b3b]">Arte que transforma espacios, calidad que se nota.</h2></div><div className="text-sm leading-7 text-[#625e57]"><p>En Cuadros Abigail creamos cuadros decorativos con fotografías e imágenes en alta resolución, laminadas para proteger su superficie y montadas sobre bastidores de madera de pino.</p><p className="mt-4">Trabajamos desde Ciudad de México y enviamos a toda la República. Cada pieza está pensada para aportar carácter, color y personalidad a tu hogar o proyecto.</p></div></div></section>
    <section id="mayoreo" className="bg-[#202b3b] px-5 py-16 text-white lg:px-8"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row md:items-center"><div className="max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[.28em] text-[#d2b17e]">Proyectos y mayoreo</p><h2 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">Un espacio especial merece arte a su medida.</h2><p className="mt-4 text-sm leading-7 text-white/70">Desarrollamos propuestas decorativas para hoteles, Airbnb, restaurantes, oficinas y proyectos comerciales. Cuéntanos qué necesitas y preparamos una cotización.</p></div><a href="https://wa.me/525515911166?text=Hola%2C%20quiero%20cotizar%20un%20proyecto%20de%20cuadros" target="_blank" rel="noreferrer" className="shrink-0 rounded-full bg-[#d2b17e] px-7 py-4 text-center text-sm font-bold text-[#202b3b] hover:bg-white">Cotizar un proyecto →</a></div></section>
    <footer id="contacto" className="bg-[#f7f5f0] px-5 py-12 lg:px-8"><div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 lg:grid-cols-4"><div className="sm:col-span-2"><p className="text-xl font-semibold tracking-[.15em] text-[#202b3b]">CUADROS ABIGAIL</p><p className="mt-3 max-w-sm text-sm leading-6 text-[#777066]">Cuadros decorativos de fabricación propia. Arte para hogares y proyectos en todo México.</p></div><div><p className="text-xs font-bold uppercase tracking-widest text-[#202b3b]">Atención</p><p className="mt-3 text-sm text-[#777066]">WhatsApp: 55 1591 1166</p><p className="mt-2 text-sm text-[#777066]">Ciudad de México</p></div><div><p className="text-xs font-bold uppercase tracking-widest text-[#202b3b]">Compra segura</p><p className="mt-3 text-sm text-[#777066]">Pagos procesados por Mercado Pago</p><p className="mt-2 text-sm text-[#777066]">Envío gratis a todo México</p></div></div><div className="mx-auto mt-10 max-w-7xl border-t border-[#e5dfd5] pt-5 text-xs text-[#999185]">© {new Date().getFullYear()} Cuadros Abigail. Todos los derechos reservados.</div></footer>

    {notice && <div role="status" className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[#202b3b] px-5 py-3 text-xs font-semibold text-white shadow-xl">{notice}</div>}
    {cartOpen && <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onMouseDown={e => { if (e.target === e.currentTarget) setCartOpen(false); }}><aside className="flex h-full w-full max-w-md flex-col bg-[#faf9f6] shadow-2xl">
      <div className="flex items-center justify-between border-b border-[#e5dfd5] px-6 py-5"><div><p className="font-serif text-2xl text-[#202b3b]">Tu carrito</p><p className="mt-1 text-xs text-[#777066]">{cartCount} producto(s)</p></div><button onClick={() => setCartOpen(false)} className="rounded-full border border-[#ded8ce] px-3 py-2 text-sm">✕</button></div>
      <div className="flex-1 overflow-y-auto px-6 py-4">{!cart.length ? <div className="py-16 text-center"><p className="font-serif text-xl text-[#202b3b]">Tu carrito está vacío</p><button onClick={() => setCartOpen(false)} className="mt-4 text-sm font-semibold text-[#9a7445]">Seguir explorando →</button></div> : <div className="space-y-5">{cart.map(item => <div key={item.item_id} className="flex gap-4 border-b border-[#e5dfd5] pb-5"><div className="h-20 w-20 shrink-0 bg-[#eeeae2]">{(item.pictures?.[0] || item.thumbnail) && <img src={(item.pictures?.[0] || item.thumbnail || "").replace(/^http:/, "https:")} alt="" className="h-full w-full object-contain" />}</div><div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-medium">{item.title}</p><p className="mt-1 text-sm font-semibold text-[#202b3b]">{money(item.price)}</p><div className="mt-2 flex items-center gap-3"><button onClick={() => updateQuantity(item.item_id, item.quantity - 1)} className="h-7 w-7 rounded-full border border-[#d8d0c4]">−</button><span className="text-xs">{item.quantity}</span><button onClick={() => updateQuantity(item.item_id, item.quantity + 1)} className="h-7 w-7 rounded-full border border-[#d8d0c4]">+</button><button onClick={() => updateQuantity(item.item_id, 0)} className="ml-auto text-xs text-[#9b6556]">Eliminar</button></div></div></div>)}</div>}</div>
      {cart.length > 0 && <div className="border-t border-[#e5dfd5] bg-white px-6 py-5"><div className="flex justify-between text-sm"><span className="text-[#777066]">Subtotal</span><strong>{money(total)}</strong></div><div className="mt-2 flex justify-between text-sm"><span className="text-[#777066]">Envío</span><strong className="text-[#56806a]">Gratis</strong></div><div className="mt-4 flex justify-between border-t border-[#eee9e1] pt-4 text-lg"><span className="font-semibold">Total</span><strong className="text-[#202b3b]">{money(total)}</strong></div><button onClick={() => setCheckoutOpen(true)} className="mt-5 w-full rounded-full bg-[#202b3b] px-5 py-4 text-sm font-bold text-white hover:bg-[#34445b]">Continuar con mis datos →</button><p className="mt-3 text-center text-[10px] text-[#999185]">Pago seguro procesado por Mercado Pago.</p></div>}
    </aside></div>}

    {checkoutOpen && <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-6"><div className="my-auto w-full max-w-xl bg-[#faf9f6] shadow-2xl">
      <div className="flex items-center justify-between border-b border-[#e5dfd5] px-6 py-5"><div><p className="font-serif text-2xl text-[#202b3b]">Datos de envío</p><p className="mt-1 text-xs text-[#777066]">Envío gratis a todo México</p></div><button onClick={() => setCheckoutOpen(false)} className="rounded-full border border-[#ded8ce] px-3 py-2 text-sm">✕</button></div>
      <form onSubmit={startPayment} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
        <label className="text-xs font-semibold text-[#625e57] sm:col-span-2">Nombre completo<input required maxLength={100} autoComplete="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={fieldClass} /></label>
        <label className="text-xs font-semibold text-[#625e57]">Correo electrónico<input required type="email" maxLength={150} autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className={fieldClass} /></label>
        <label className="text-xs font-semibold text-[#625e57]">Teléfono<input required type="tel" maxLength={20} autoComplete="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className={fieldClass} /></label>
        <label className="text-xs font-semibold text-[#625e57] sm:col-span-2">Calle<input required maxLength={120} autoComplete="address-line1" value={form.street} onChange={e => setForm({ ...form, street: e.target.value })} className={fieldClass} /></label>
        <label className="text-xs font-semibold text-[#625e57]">Número exterior<input required maxLength={20} value={form.number} onChange={e => setForm({ ...form, number: e.target.value })} className={fieldClass} /></label>
        <label className="text-xs font-semibold text-[#625e57]">Colonia<input required maxLength={100} autoComplete="address-level3" value={form.neighborhood} onChange={e => setForm({ ...form, neighborhood: e.target.value })} className={fieldClass} /></label>
        <label className="text-xs font-semibold text-[#625e57]">Código postal<input required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="postal-code" value={form.zip} onChange={e => setForm({ ...form, zip: e.target.value })} className={fieldClass} /></label>
        <label className="text-xs font-semibold text-[#625e57]">Alcaldía / Municipio<input required maxLength={100} autoComplete="address-level2" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className={fieldClass} /></label>
        <label className="text-xs font-semibold text-[#625e57] sm:col-span-2">Estado<input required maxLength={100} autoComplete="address-level1" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} className={fieldClass} /></label>
        <div className="rounded-lg bg-[#ede9e1] p-4 text-sm sm:col-span-2"><div className="flex justify-between"><span>Productos</span><strong>{money(total)}</strong></div><div className="mt-1 flex justify-between"><span>Envío</span><strong className="text-[#56806a]">Gratis</strong></div><div className="mt-3 flex justify-between border-t border-[#d8d0c4] pt-3 text-base"><strong>Total a pagar</strong><strong>{money(total)}</strong></div></div>
        <button type="submit" disabled={busy || !cart.length} className="rounded-full bg-[#202b3b] px-5 py-4 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2">{busy ? "Preparando pago..." : "Continuar a Mercado Pago →"}</button>
        <p className="text-center text-[10px] leading-5 text-[#999185] sm:col-span-2">Tus datos se utilizan para procesar el pedido y coordinar la entrega. El pago se realiza en el entorno seguro de Mercado Pago.</p>
      </form>
    </div></div>}
  </main>;
}
