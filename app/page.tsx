import { createClient } from "@supabase/supabase-js";
import Storefront from "@/components/storefront";

export const revalidate = 60;
type Product = { item_id: string; title: string; price: number; currency_id: string; thumbnail: string | null; pictures: string[] | null; category_id: string | null };

async function getProducts(): Promise<Product[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return [];
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await supabase.from("catalog_products").select("item_id,title,price,currency_id,thumbnail,pictures,category_id")
      .eq("is_active", true).eq("is_hidden", false).order("updated_at", { ascending: false }).limit(120);
    if (error) { console.error("Catalog query failed", error.message); return []; }
    return (data ?? []) as Product[];
  } catch (error) { console.error("Catalog unavailable", error); return []; }
}
export default async function Home() { const products = await getProducts(); return <Storefront products={products} />; }
