import { Headphones, Laptop, Smartphone, Watch, type LucideIcon } from 'lucide-react';

export { products, type Product } from '@workspace/catalog';

export const categories: { en: string; ar: string; icon: LucideIcon; count: string }[] = [
  { en: 'iPhone', ar: 'آيفون', icon: Smartphone, count: '01' },
  { en: 'Samsung', ar: 'سامسونج', icon: Smartphone, count: '02' },
  { en: 'Apple Products', ar: 'منتجات أبل', icon: Laptop, count: '05' },
  { en: 'Accessories', ar: 'إكسسوارات', icon: Headphones, count: '04' },
  { en: 'Smart Devices', ar: 'أجهزة ذكية', icon: Watch, count: '02' },
];
