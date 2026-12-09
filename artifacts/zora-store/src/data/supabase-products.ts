import type { Product } from '@workspace/catalog';
import { supabase } from '@/lib/supabase';

type ProductRow = {
  id: string;
  name: string;
  ar_name: string;
  category: string;
  ar_category: string;
  groups: string[] | null;
  description: string;
  ar_description: string;
  image_url: string;
  image_fit: string | null;
  source_url: string | null;
  estimated_price: boolean;
  original_price_kwd: number | string;
  sale_price_kwd: number | string;
  discount_percent: number;
  badge: string | null;
};

function parsePrice(value: number | string): number {
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0) {
    throw new Error('Product data is unavailable.');
  }
  return price;
}

function toProduct(row: ProductRow): Product {
  if (!row.id || !row.name || !row.category || !row.image_url) {
    throw new Error('Product data is unavailable.');
  }

  return {
    id: row.id,
    name: row.name,
    arName: row.ar_name || row.name,
    category: row.category,
    arCategory: row.ar_category || row.category,
    groups: Array.isArray(row.groups) ? row.groups.filter((group): group is string => typeof group === 'string') : [],
    description: row.description || '',
    arDescription: row.ar_description || row.description || '',
    image: row.image_url,
    imageFit: row.image_fit === 'cover' ? 'cover' : 'contain',
    sourceUrl: row.source_url || undefined,
    estimatedPrice: Boolean(row.estimated_price),
    originalPriceKwd: parsePrice(row.original_price_kwd),
    salePriceKwd: parsePrice(row.sale_price_kwd),
    discountPercent: Number(row.discount_percent) || 0,
    badge: row.badge || undefined,
  };
}

export async function fetchSupabaseProducts(): Promise<Product[]> {
  if (!supabase) {
    throw new Error('Product connection is not configured.');
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select(
        'id,name,ar_name,category,ar_category,groups,description,ar_description,image_url,image_fit,source_url,estimated_price,original_price_kwd,sale_price_kwd,discount_percent,badge',
      )
      .order('created_at', { ascending: true })
      .order('id', { ascending: true });

    if (error || !Array.isArray(data)) {
      throw new Error('Product service is temporarily unavailable.');
    }
    return (data as unknown as ProductRow[]).map(toProduct);
  } catch {
    throw new Error('Product service is temporarily unavailable.');
  }
}
