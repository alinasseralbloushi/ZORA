import type { Product } from './index';

type AppleItem = {
  id: string;
  name: string;
  arName: string;
  group: 'Apple Watch' | 'AirPods';
  description: string;
  arDescription: string;
  image: string;
  sourceUrl: string;
  appleUsdPrice: number;
};

// Illustrative KWD values, not confirmed Kuwait retail prices.
const referenceUsdPerKwd = 3.2091;
const appleItems: AppleItem[] = [
  {
    id: 'apple-watch-series-12', name: 'Apple Watch Series 12', arName: 'أبل ووتش سيريس 12',
    group: 'Apple Watch',
    description: 'The latest Series watch with Apple’s Health Sensing System. Available in aluminum, titanium, and ceramic finishes.',
    arDescription: 'ساعة سيريس الأحدث مع نظام استشعار الصحة من Apple. تتوفر بإصدارات الألمنيوم والتيتانيوم والسيراميك.',
    image: 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/watch-compare-series-12-202609?wid=520&hei=520&fmt=png-alpha&.v=eEpjZGlsbzI4YmtuR2pKQXNDTzZ5M0ZLRG9pNmhWMEtWWTF2Vk1nWEZPbERrbkNTUjRjeWMzS083WGlUYmh1ZjAzOVFHb3N0MkVmS01ZcFh0d1Y4R25yZ1VoS3RaaGR1amtBSWJUdGZlM2M',
    sourceUrl: 'https://www.apple.com/apple-watch-series-12/specs/', appleUsdPrice: 399,
  },
  {
    id: 'apple-watch-ultra-4', name: 'Apple Watch Ultra 4', arName: 'أبل ووتش ألترا 4',
    group: 'Apple Watch',
    description: 'Apple’s sports and adventure watch in natural or black titanium, with the Health Sensing System.',
    arDescription: 'ساعة Apple للرياضة والمغامرات، بتيتانيوم طبيعي أو أسود، مع نظام استشعار الصحة.',
    image: 'https://www.apple.com/newsroom/images/2026/09/apple-unveils-apple-watch-ultra-4/article/Apple-Watch-Ultra-4-Ocean-Band-translucent-kelp-260909_inline.jpg.large.jpg',
    sourceUrl: 'https://www.apple.com/apple-watch-ultra-4/', appleUsdPrice: 799,
  },
  {
    id: 'apple-watch-se-3', name: 'Apple Watch SE 3', arName: 'أبل ووتش SE 3',
    group: 'Apple Watch',
    description: 'Essential health and fitness features with the S10 chip. Available in 40mm and 44mm aluminum cases.',
    arDescription: 'مزايا الصحة واللياقة الأساسية مع شريحة S10. تتوفر بهيكل ألمنيوم بقياس 40 أو 44 مم.',
    image: 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/watch-compare-se-3-202609?wid=520&hei=520&fmt=png-alpha&.v=eEpjZGlsbzI4YmtuR2pKQXNDTzZ5ekhaamlqcFJZSks4dDNjRlpIWmZyMkNwenZmdENrN1NaTUE5TldXRk5lalB3a3pOZFM1cm5iZlQxd0NvYVFSTTE4UVZLWHpaNTZzV1BXaXNXYnlOUG8',
    sourceUrl: 'https://www.apple.com/apple-watch-se-3/specs/', appleUsdPrice: 249,
  },
  {
    id: 'airpods-5', name: 'AirPods 5 · USB-C Case', arName: 'إيربودز 5 · علبة USB-C',
    group: 'AirPods',
    description: 'Active Noise Cancellation, Adaptive Audio, and a USB-C charging case.',
    arDescription: 'إلغاء ضوضاء نشط وصوت متكيف، مع علبة شحن USB-C.',
    image: 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/airpods-5-down-compare-202509?wid=420&hei=500&fmt=jpeg&qlt=90&.v=YVpFbTJpUzNwM04yTmZjRFl1Q2hmbk1yMUpwVHBiWWVTR0JjOGRhZzE1MWZoWEFrZzZyNzRKRU1rc296ejZTN3VUb3VPa2FUZVhQMFhDQnVBMWhwQXk4QzhmNWt0V3lrRDJrUFBJRE5WMm8',
    sourceUrl: 'https://www.apple.com/airpods-5/', appleUsdPrice: 129,
  },
  {
    id: 'airpods-5-wireless', name: 'AirPods 5 · Wireless Charging Case', arName: 'إيربودز 5 · علبة شحن لاسلكي',
    group: 'AirPods',
    description: 'Active Noise Cancellation, volume swipe, and a wireless charging case with a Find My speaker.',
    arDescription: 'إلغاء ضوضاء نشط وتحكم بالصوت بالسحب، وعلبة شحن لاسلكي مع مكبر صوت لتحديد الموقع.',
    image: 'https://www.apple.com/v/airpods-5/b/images/specs/hero_airpods_5gen_wireless__c73r67vwo7wy_large.jpg',
    sourceUrl: 'https://www.apple.com/airpods-5/', appleUsdPrice: 149,
  },
  {
    id: 'airpods-pro-3', name: 'AirPods Pro 3', arName: 'إيربودز برو 3',
    group: 'AirPods',
    description: 'In-ear Active Noise Cancellation, heart rate sensing during workouts, and a MagSafe USB-C charging case.',
    arDescription: 'إلغاء ضوضاء نشط داخل الأذن واستشعار نبض القلب أثناء التمرين، مع علبة شحن MagSafe USB-C.',
    image: 'https://www.apple.com/v/airpods-pro/t/images/overview/welcome/hero__b0eal3mn03ua_large.jpg',
    sourceUrl: 'https://www.apple.com/airpods-pro/', appleUsdPrice: 249,
  },
  {
    id: 'airpods-max-2', name: 'AirPods Max 2', arName: 'إيربودز ماكس 2',
    group: 'AirPods',
    description: 'Over-ear headphones with Active Noise Cancellation, Adaptive Audio, and Personalized Spatial Audio.',
    arDescription: 'سماعات فوق الأذن مع إلغاء ضوضاء نشط وصوت متكيف وصوت مكاني مخصص.',
    image: 'https://www.apple.com/v/airpods/ag/images/overview/airpods_max_purple__d9y3g3n7cnyq_large.png',
    sourceUrl: 'https://www.apple.com/airpods-max/', appleUsdPrice: 549,
  },
];

export const appleCollection: Product[] = appleItems.map(item => {
  const price = Number((item.appleUsdPrice / referenceUsdPerKwd).toFixed(3));
  return {
    id: item.id, name: item.name, arName: item.arName,
    category: item.group === 'Apple Watch' ? 'Smart devices' : 'Audio',
    arCategory: item.group === 'Apple Watch' ? 'ساعات أبل' : 'سماعات أبل',
    groups: ['Apple Products', item.group, ...(item.group === 'Apple Watch' ? ['Smart Devices'] : ['Accessories'])],
    description: item.description, arDescription: item.arDescription,
    image: item.image, imageFit: 'contain', sourceUrl: item.sourceUrl,
    originalPriceKwd: price, salePriceKwd: price, discountPercent: 0,
    estimatedPrice: true, badge: 'New',
  };
});
