import { Headphones, Laptop, Smartphone, Watch, type LucideIcon } from 'lucide-react';

export type Product = {
  id: string;
  name: string;
  arName: string;
  category: string;
  arCategory: string;
  groups?: string[];
  description: string;
  arDescription: string;
  image: string;
  originalPriceKwd: number;
  salePriceKwd: number;
  discountPercent: number;
  badge?: string;
};

export const products: Product[] = [
  { id: 'iphone-16-pro', name: 'iPhone 16 Pro · 256GB', arName: 'آيفون 16 برو · 256 جيجابايت', category: 'Phones', arCategory: 'هواتف', groups: ['iPhone', 'Apple Products'], description: 'A18 Pro chip. Camera Control. 4K 120 fps Dolby Vision.', arDescription: 'شريحة A18 Pro وتحكم الكاميرا وتصوير Dolby Vision بدقة 4K.', image: 'https://images.pexels.com/photos/788946/pexels-photo-788946.jpeg?auto=compress&cs=tinysrgb&w=900', originalPriceKwd: 449.9, salePriceKwd: 399.9, discountPercent: 11, badge: 'Bestseller' },
  { id: 'galaxy-s25-ultra', name: 'Samsung Galaxy S25 Ultra', arName: 'سامسونج جالاكسي S25 ألترا', category: 'Phones', arCategory: 'هواتف', groups: ['Samsung'], description: 'Galaxy AI, a vivid 6.9-inch display and pro-grade camera.', arDescription: 'Galaxy AI وشاشة نابضة بالحياة 6.9 بوصة وكاميرا احترافية.', image: 'https://images.pexels.com/photos/404280/pexels-photo-404280.jpeg?auto=compress&cs=tinysrgb&w=900', originalPriceKwd: 429.9, salePriceKwd: 379.9, discountPercent: 12, badge: 'Just in' },
  { id: 'macbook-air-m3', name: 'MacBook Air 13” · M3', arName: 'ماك بوك إير 13 بوصة · M3', category: 'Computers', arCategory: 'كمبيوتر', groups: ['Apple Products'], description: 'Supercharged by M3. Up to 18 hours of battery life.', arDescription: 'أداء فائق بمعالج M3 وبطارية تدوم حتى 18 ساعة.', image: 'https://images.pexels.com/photos/18105/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=900', originalPriceKwd: 429.9, salePriceKwd: 389.9, discountPercent: 9 },
  { id: 'airpods-pro-2', name: 'AirPods Pro (2nd generation)', arName: 'إيربودز برو (الجيل الثاني)', category: 'Audio', arCategory: 'صوتيات', groups: ['Apple Products', 'Accessories'], description: 'Intelligent noise control. Personalised spatial audio.', arDescription: 'تحكم ذكي بالضوضاء وصوت مكاني مخصص.', image: 'https://images.pexels.com/photos/8534088/pexels-photo-8534088.jpeg?auto=compress&cs=tinysrgb&w=900', originalPriceKwd: 99.9, salePriceKwd: 79.9, discountPercent: 20, badge: '−20%' },
  { id: 'apple-watch-s10', name: 'Apple Watch Series 10 · 46mm', arName: 'أبل ووتش سيريس 10 · 46 مم', category: 'Smart devices', arCategory: 'أجهزة ذكية', groups: ['Apple Products', 'Smart Devices'], description: 'Our thinnest watch. A bigger display for more insight.', arDescription: 'أنحف ساعاتنا مع شاشة أكبر لمعلومات أكثر.', image: 'https://images.pexels.com/photos/437037/pexels-photo-437037.jpeg?auto=compress&cs=tinysrgb&w=900', originalPriceKwd: 159.9, salePriceKwd: 139.9, discountPercent: 13 },
  { id: 'ipad-air-m2', name: 'iPad Air 11” · M2', arName: 'آيباد إير 11 بوصة · M2', category: 'Tablets', arCategory: 'أجهزة لوحية', groups: ['Apple Products'], description: 'A brilliant Liquid Retina display. Ready for anything.', arDescription: 'شاشة Liquid Retina مذهلة وجاهز لكل شيء.', image: 'https://images.pexels.com/photos/1334597/pexels-photo-1334597.jpeg?auto=compress&cs=tinysrgb&w=900', originalPriceKwd: 249.9, salePriceKwd: 219.9, discountPercent: 12 },
  { id: 'sony-wh1000xm5', name: 'Sony WH-1000XM5', arName: 'سوني WH-1000XM5', category: 'Audio', arCategory: 'صوتيات', groups: ['Accessories'], description: 'Silence the world with industry-leading noise cancellation.', arDescription: 'اعزل العالم بإلغاء ضوضاء رائد في فئته.', image: 'https://images.pexels.com/photos/3394665/pexels-photo-3394665.jpeg?auto=compress&cs=tinysrgb&w=900', originalPriceKwd: 129.9, salePriceKwd: 109.9, discountPercent: 15 },
  { id: 'anker-737', name: 'Anker Prime Power Bank 20K', arName: 'أنكر برايم باور بانك 20 ألف', category: 'Accessories', arCategory: 'إكسسوارات', groups: ['Accessories'], description: 'Fast, high-capacity power. A smarter way to stay charged.', arDescription: 'طاقة سريعة وسعة كبيرة لتبقى أجهزتك مشحونة.', image: 'https://images.pexels.com/photos/4526407/pexels-photo-4526407.jpeg?auto=compress&cs=tinysrgb&w=900', originalPriceKwd: 49.9, salePriceKwd: 39.9, discountPercent: 20 },
  { id: 'galaxy-buds3', name: 'Samsung Galaxy Buds3 Pro', arName: 'سامسونج جالاكسي بودز 3 برو', category: 'Audio', arCategory: 'صوتيات', groups: ['Samsung', 'Accessories', 'Smart Devices'], description: 'Premium sound, intelligent ANC and a comfortable fit.', arDescription: 'صوت مميز وعزل ضوضاء ذكي وراحة طوال اليوم.', image: 'https://images.pexels.com/photos/8534088/pexels-photo-8534088.jpeg?auto=compress&cs=tinysrgb&w=900', originalPriceKwd: 89.9, salePriceKwd: 74.9, discountPercent: 17 },
];

export const categories: { en: string; ar: string; icon: LucideIcon; count: string }[] = [
  { en: 'iPhone', ar: 'آيفون', icon: Smartphone, count: '01' },
  { en: 'Samsung', ar: 'سامسونج', icon: Smartphone, count: '02' },
  { en: 'Apple Products', ar: 'منتجات أبل', icon: Laptop, count: '05' },
  { en: 'Accessories', ar: 'إكسسوارات', icon: Headphones, count: '04' },
  { en: 'Smart Devices', ar: 'أجهزة ذكية', icon: Watch, count: '02' },
];
