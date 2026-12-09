import { Headphones, Laptop, Smartphone, Tablet, Watch, type LucideIcon } from 'lucide-react';
import type { Product } from '@workspace/catalog';

export type { Product } from '@workspace/catalog';

type CategoryDefinition = {
  en: string;
  ar: string;
  icon: LucideIcon;
};

const categoryDefinitions: CategoryDefinition[] = [
  { en: 'iPhone', ar: 'آيفون', icon: Smartphone },
  { en: 'Apple Watch', ar: 'ساعات أبل', icon: Watch },
  { en: 'AirPods', ar: 'سماعات أبل', icon: Headphones },
  { en: 'Mac', ar: 'ماك', icon: Laptop },
  { en: 'iPad', ar: 'آيباد', icon: Tablet },
  { en: 'Apple Products', ar: 'منتجات أبل', icon: Laptop },
  { en: 'Accessories', ar: 'الإكسسوارات', icon: Headphones },
  { en: 'Smart Devices', ar: 'الأجهزة الذكية', icon: Watch },
  { en: 'Phones', ar: 'هواتف', icon: Smartphone },
  { en: 'Audio', ar: 'الصوتيات', icon: Headphones },
  { en: 'Computers', ar: 'أجهزة الكمبيوتر', icon: Laptop },
  { en: 'Tablets', ar: 'الأجهزة اللوحية', icon: Tablet },
];

export function buildCategories(products: Product[]) {
  const groups = new Set(
    products.flatMap((product) => product.groups?.length ? product.groups : [product.category]),
  );
  const orderedGroups = [
    ...categoryDefinitions.filter((definition) => groups.has(definition.en)),
  ].map((definition) => definition.en);
  const allGroups = [
    ...orderedGroups,
    ...[...groups]
      .filter((group) => !categoryDefinitions.some((definition) => definition.en === group))
      .sort((a, b) => a.localeCompare(b)),
  ];

  return allGroups.map((group) => {
    const definition = categoryDefinitions.find((item) => item.en === group);
    const count = products.filter((product) =>
      product.groups?.length ? product.groups.includes(group) : product.category === group,
    ).length;
    return {
      en: group,
      ar: definition?.ar ?? group,
      icon: definition?.icon ?? Laptop,
      count: String(count).padStart(2, '0'),
    };
  });
}
