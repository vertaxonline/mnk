import type { RepoImageItem } from './githubApi';

export interface CatalogCategoryNode {
  id: string;
  label: string;
  subcategories: string[];
}

export interface CatalogDomainNode {
  id: string;
  label: string;
  categories: CatalogCategoryNode[];
}

export const DEFAULT_ROOT_FOLDER = 'hostingImages';

export const CATALOG_HIERARCHY: CatalogDomainNode[] = [
  {
    id: 'birthdaygift',
    label: 'Birthday & Gifts',
    categories: [
      {
        id: 'cake',
        label: 'Cake',
        subcategories: [
          'chocolate-cake',
          'black-forest',
          'red-velvet',
          'butterscotch',
          'pineapple',
          'photo-cake',
          'designer-cake',
          'heart-shape',
        ],
      },
      {
        id: 'flowers',
        label: 'Flowers',
        subcategories: ['rose', 'lily', 'orchid', 'mixed-bouquet'],
      },
      {
        id: 'teddy-bear',
        label: 'Teddy Bear',
        subcategories: ['small', 'medium', 'giant', 'heart-teddy'],
      },
      {
        id: 'gift-combos',
        label: 'Gift Combos',
        subcategories: ['cake-flower', 'teddy-chocolate', 'birthday-hamper', 'premium-combo'],
      },
      {
        id: 'photo-gifts',
        label: 'Photo Gifts',
        subcategories: ['photo-frame', 'photo-cushion', 'photo-lamp', 'photo-keychain'],
      },
      {
        id: 'decoration',
        label: 'Decoration',
        subcategories: ['balloons', 'banners', 'birthday-caps', 'party-kit', 'led-decoration'],
      },
      {
        id: 'chocolates',
        label: 'Chocolates',
        subcategories: [
          'chocolate-box',
          'ferrero-rocher',
          'chocolate-bouquet',
          'premium-chocolates',
        ],
      },
      {
        id: 'mugs',
        label: 'Mugs',
        subcategories: ['photo-mug', 'magic-mug', 'printed-mug'],
      },
      {
        id: 'greeting-cards',
        label: 'Greeting Cards',
        subcategories: ['handmade', 'pop-up', 'photo-card', 'personalized'],
      },
      {
        id: 'lamps',
        label: 'Lamps',
        subcategories: ['moon-lamp', 'led-photo-lamp', '3d-night-lamp'],
      },
      { id: 'watches', label: 'Watches', subcategories: [] },
      { id: 'perfumes', label: 'Perfumes', subcategories: [] },
      { id: 'soft-toys', label: 'Soft Toys', subcategories: [] },
      { id: 'jewelry', label: 'Jewelry', subcategories: [] },
      { id: 'keychains', label: 'Keychains', subcategories: [] },
      { id: 'wallets', label: 'Wallets', subcategories: [] },
      { id: 'plants', label: 'Plants', subcategories: [] },
      { id: 'personalized-gifts', label: 'Personalized Gifts', subcategories: [] },
      { id: 'pant', label: 'Pant', subcategories: [] },
      { id: 'jeans', label: 'Jeans', subcategories: [] },
      { id: 'other', label: 'Other', subcategories: [] },
    ],
  },
  {
    id: 'fashion',
    label: 'Fashion & Apparel',
    categories: [
      { id: 'shirt', label: 'Shirt', subcategories: ['formal', 'casual', 'printed', 'oversized'] },
      { id: 'pant', label: 'Pant', subcategories: ['chinos', 'trousers', 'cargos'] },
      { id: 'jeans', label: 'Jeans', subcategories: ['slim-fit', 'regular', 'relaxed'] },
      { id: 'shoes', label: 'Shoes', subcategories: ['sneakers', 'formal', 'sports'] },
      { id: 'accessories', label: 'Accessories', subcategories: ['belts', 'sunglasses', 'caps'] },
      { id: 'other', label: 'Other', subcategories: [] },
    ],
  },
];

export function formatProductFolderName(num: number): string {
  const safe = Math.max(1, Math.floor(num));
  return `product-${String(safe).padStart(3, '0')}`;
}

export function getNextProductNumber(
  parentFolder: string,
  existingImages: RepoImageItem[],
  existingFolders: string[]
): number {
  const cleanParent = parentFolder.replace(/^\/+|\/+$/g, '');
  const prefix = cleanParent ? `${cleanParent}/` : '';
  let maxNum = 0;

  const inspectFolder = (folderPath: string) => {
    if (!folderPath) return;
    if (prefix && !folderPath.startsWith(prefix)) return;
    const rel = prefix ? folderPath.slice(prefix.length) : folderPath;
    const firstSegment = rel.split('/')[0] ?? '';
    const match = firstSegment.match(/^product-(\d+)$/i);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  };

  for (const f of existingFolders) {
    inspectFolder(f);
  }
  for (const img of existingImages) {
    inspectFolder(img.folder);
  }

  return maxNum + 1;
}
