import { Headphones, Laptop, Smartphone, Tablet, Watch, type LucideIcon } from 'lucide-react';
import { products } from '@workspace/catalog';

export { products, type Product } from '@workspace/catalog';

const countProductsInGroup = (group: string) =>
  String(products.filter(product => product.groups?.includes(group)).length).padStart(2, '0');

export const categories: { en: string; ar: string; icon: LucideIcon; count: string }[] = [
  { en: 'iPhone', ar: 'آيفون', icon: Smartphone, count: countProductsInGroup('iPhone') },
  { en: 'Apple Watch', ar: 'ساعات أبل', icon: Watch, count: countProductsInGroup('Apple Watch') },
  { en: 'AirPods', ar: 'سماعات أبل', icon: Headphones, count: countProductsInGroup('AirPods') },
  { en: 'Mac', ar: 'ماك', icon: Laptop, count: countProductsInGroup('Mac') },
  { en: 'iPad', ar: 'آيباد', icon: Tablet, count: countProductsInGroup('iPad') },
  { en: 'Apple Products', ar: 'منتجات أبل', icon: Laptop, count: countProductsInGroup('Apple Products') },
];
