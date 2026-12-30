import type {
  CommunityPost,
  DigitalProduct,
  PartnerVendor,
  Product,
  VipTierId,
} from '../types';

export const BRAND_SLOGANS = [
  'BEYOND LUXURY. BEYOND INFINITY.',
  'Votre style. Votre pouvoir. Votre univers.',
  'Le prestige n’a pas de limites.',
  'Ne suivez pas les tendances. Créez-les.',
  'Le futur de la mode commence ici.',
  'Portez l’exception. Vivez la différence.',
];

// Generated studio product assets (zero humans, zero text, exact obsidian/violet/blue/gold lighting)
export const IMG_SNEAKER_OBSIDIAN = '/src/assets/images/xenyx_sneaker_obsidian_1797679596048.jpg';
export const IMG_JACKET_MONOLITH = '/src/assets/images/xenyx_jacket_monolith_1797679596946.jpg';
export const IMG_WATCH_CHRONOS = '/src/assets/images/xenyx_watch_chronos_1797679596497.jpg';
export const IMG_BAG_PRISM = '/src/assets/images/xenyx_bag_prism_1797679597712.jpg';
export const IMG_DIGITAL_BUNDLE = '/src/assets/images/xenyx_digital_bundle_1797679597654.jpg';
export const IMG_BOOTS_CYBER = '/src/assets/images/xenyx_boots_cyber_1797679597802.jpg';

export const PHYSICAL_PRODUCTS: Product[] = [
  {
    id: 'xenyx-jacket-monolith',
    name: 'Veste Monolith Prime',
    category: 'clothing',
    priceUsd: 485,
    image: IMG_JACKET_MONOLITH,
    gallery: [IMG_JACKET_MONOLITH, IMG_BAG_PRISM],
    description:
      'Veste architecturale en soie technique matelassée, revers géométriques taillés au laser, liserés or lumineux et doublure thermorégulante.',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: ['Obsidienne', 'Or / Violet'],
    stock: 9,
    featured: true,
    edition: 'Édition Limitée',
    vendorName: 'Maison XENYX Haïti',
    material: 'Soie technique & nylon balistique',
  },
  {
    id: 'xenyx-sneaker-nebula',
    name: 'Sneaker Nebula Carbon',
    category: 'shoes',
    priceUsd: 340,
    image: IMG_SNEAKER_OBSIDIAN,
    gallery: [IMG_SNEAKER_OBSIDIAN, IMG_BOOTS_CYBER],
    description:
      'Tige tissée en fibre de carbone noire, renforts dorés brossés et semelle aérienne translucide aux reflets bleu électrique et violet néon.',
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    colors: ['Obsidienne', 'Bleu électrique', 'Violet néon'],
    stock: 14,
    featured: true,
    edition: 'Drop Signature',
    vendorName: 'XENYX Lab Footwear',
    material: 'Carbone tressé & TPU optique',
  },
  {
    id: 'xenyx-watch-chronos',
    name: 'Montre Chronos Tourbillon',
    category: 'accessories',
    priceUsd: 1290,
    image: IMG_WATCH_CHRONOS,
    gallery: [IMG_WATCH_CHRONOS, IMG_DIGITAL_BUNDLE],
    description:
      'Boîtier octogonal en titane sombre brossé, verre saphir bombé, mouvement squelette à engrenages dorés et bague interne bleu électrique.',
    sizes: ['40mm', '42mm'],
    colors: ['Titane / Or', 'Bleu électrique'],
    stock: 5,
    featured: true,
    edition: 'Haute Horlogerie',
    vendorName: 'Atelier Chronos Prime',
    material: 'Titane grade 5 & verre saphir',
  },
  {
    id: 'xenyx-bag-prism',
    name: 'Sac Prism Facette',
    category: 'accessories',
    priceUsd: 590,
    image: IMG_BAG_PRISM,
    gallery: [IMG_BAG_PRISM, IMG_JACKET_MONOLITH],
    description:
      'Mini-sac structuré en cuir obsidienne facetté, poignée métallique gunmetal et fermoir géométrique laqué or, violet et bleu électrique.',
    sizes: ['Unique'],
    colors: ['Obsidienne', 'Or / Violet'],
    stock: 7,
    featured: true,
    edition: 'Capsule Prestige',
    vendorName: 'Maison XENYX Haïti',
    material: 'Cuir pleine fleur & alliage anodisé',
  },
  {
    id: 'xenyx-boots-apex',
    name: 'Bottes Apex Sculptural',
    category: 'shoes',
    priceUsd: 460,
    image: IMG_BOOTS_CYBER,
    gallery: [IMG_BOOTS_CYBER, IMG_SNEAKER_OBSIDIAN],
    description:
      'Bottes en cuir de veau satiné noir, boucles titane usinées et talon géométrique ajouré rehaussé d’une plaque dorée lumineuse.',
    sizes: ['37', '38', '39', '40', '41', '42'],
    colors: ['Obsidienne', 'Or'],
    stock: 6,
    featured: true,
    edition: 'Édition Atelier',
    vendorName: 'XENYX Lab Footwear',
    material: 'Cuir de veau satiné & aluminium usiné',
  },
  {
    id: 'xenyx-coat-eclipse',
    name: 'Blouson Éclipse Atelier',
    category: 'clothing',
    priceUsd: 395,
    image: IMG_JACKET_MONOLITH,
    gallery: [IMG_JACKET_MONOLITH, IMG_WATCH_CHRONOS],
    description:
      'Coupe structurée épaulée, col montant modulable, zips étanches anthracite et surpiqûres dorées signature sur trame noire profonde.',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Obsidienne', 'Violet néon'],
    stock: 11,
    vendorName: 'Partenaire Caraïbes Couture',
    material: 'Gabardine technique déperlante',
  },
];

export const DIGITAL_PRODUCTS: DigitalProduct[] = [
  {
    id: 'dig-vault-monolith',
    title: 'Vault 3D — Textures & Shaders Obsidienne',
    category: 'designs',
    priceUsd: 49,
    format: 'GLB + Blender + Textures 4K',
    fileSize: '1.2 Go',
    license: 'Licence commerciale individuelle',
    description:
      'Collection de surfaces métalliques brossées, verre irisé, or anodisé et prismes géométriques pour créateurs 3D et directeurs artistiques.',
    accent: 'violet',
    coverImage: IMG_DIGITAL_BUNDLE,
    highlights: ['24 matériaux PBR calibrés', 'Éclairages studio obscurs inclus', 'Compatible Blender & Unreal'],
    featured: true,
  },
  {
    id: 'dig-ebook-future-luxury',
    title: 'Manifeste du Luxe Futuriste (E-book)',
    category: 'ebooks',
    priceUsd: 24,
    format: 'PDF Interactif & EPUB',
    fileSize: '42 Mo',
    license: 'Lecture personnelle illimitée',
    description:
      'Un ouvrage stratégique explorant l’identité visuelle, le positionnement haut de gamme international et l’architecture de marque depuis Haïti.',
    accent: 'gold',
    highlights: ['168 pages illustrées', 'Études de cas mode & digital', 'Checklist de lancement de collection'],
    featured: true,
  },
  {
    id: 'dig-guide-style',
    title: 'Guide d’Architecture Vestimentaire Prime',
    category: 'guides',
    priceUsd: 19,
    format: 'PDF Haute Définition',
    fileSize: '28 Mo',
    license: 'Usage personnel',
    description:
      'Guide pratique pour associer silhouettes structurées, palettes nocturnes, matières techniques et accents métalliques avec justesse.',
    accent: 'blue',
    highlights: ['Matrices d’accords chromatiques', 'Guide d’entretien des cuirs & soies', 'Formats mobile et impression'],
  },
  {
    id: 'dig-template-lookbook',
    title: 'Template Lookbook Éditorial Sombre',
    category: 'templates',
    priceUsd: 35,
    format: 'Figma & Kit Typographique',
    fileSize: '86 Mo',
    license: 'Licence studio (5 projets)',
    description:
      'Système complet de mise en page pour présenter vos collections de mode, fiches produits et catalogues digitaux dans une esthétique nocturne.',
    accent: 'violet',
    highlights: ['40 écrans modulaires', 'Grilles responsive desktop & mobile', 'Variables de couleurs centralisées'],
  },
  {
    id: 'dig-wallpapers-infinity',
    title: 'Pack Wallpapers Horizon Infinyx 8K',
    category: 'wallpapers',
    priceUsd: 12,
    format: 'PNG & JPG 8K (Mobile + Desktop)',
    fileSize: '190 Mo',
    license: 'Usage personnel multi-appareils',
    description:
      '18 compositions abstraites lumineuses aux teintes obsidienne, violet néon, bleu électrique et or pur pour téléphone, tablette et écran large.',
    accent: 'blue',
    highlights: ['Formats 16:9, 21:9 et 9:16', 'Zéro compression visible', 'Mises à jour saisonnières prévues'],
  },
  {
    id: 'dig-design-monograms',
    title: 'Système Géométrique & Cadres Luxe',
    category: 'designs',
    priceUsd: 29,
    format: 'SVG Vectoriel + PNG Transparent',
    fileSize: '54 Mo',
    license: 'Licence commerciale standard',
    description:
      'Bibliothèque de bordures angulaires, cadres prismatiques et motifs vectoriels inspirés de l’orfèvrerie contemporaine.',
    accent: 'gold',
    highlights: ['60 vecteurs modifiables', 'Épaisseurs de trait équilibrées', 'Optimisés impression et écran'],
  },
];

export interface VipTierConfig {
  id: VipTierId;
  name: string;
  discountPercent: number;
  monthlyFeeUsd: number;
  accent: 'blue' | 'gold' | 'violet';
  tagline: string;
  perks: string[];
}

export const VIP_TIERS: VipTierConfig[] = [
  {
    id: 'SILVER',
    name: 'SILVER',
    discountPercent: 5,
    monthlyFeeUsd: 19,
    accent: 'blue',
    tagline: 'L’entrée dans le cercle privé XENYX INFINYX PRIME.',
    perks: [
      'Réduction permanente de 5 % sur la boutique',
      'Accès prioritaire 12h avant les lancements publics',
      'Cumul de points fidélité sur chaque commande',
      'Alertes sur les créations Digital Store',
    ],
  },
  {
    id: 'GOLD',
    name: 'GOLD',
    discountPercent: 12,
    monthlyFeeUsd: 49,
    accent: 'gold',
    tagline: 'Privilèges étendus, ventes privées et récompenses accélérées.',
    perks: [
      'Réduction permanente de 12 % sur toute la boutique',
      'Accès anticipé 48h aux éditions limitées',
      'Invitations aux ventes privées saisonnières',
      'Cadeau numérique exclusif chaque trimestre',
      'Support client prioritaire par canal dédié',
    ],
  },
  {
    id: 'INFINITY',
    name: 'INFINITY',
    discountPercent: 20,
    monthlyFeeUsd: 119,
    accent: 'violet',
    tagline: 'L’expérience absolue sans frontières ni compromis.',
    perks: [
      'Réduction permanente de 20 % sur l’ensemble des collections',
      'Accès anticipé 72h et réservations personnalisées',
      'Livraison internationale offerte dès la première pièce',
      'Accès inclus à une sélection Digital Store trimestrielle',
      'Accompagnement stylistique et conciergerie privée',
      'Distinction honorifique au sein de la communauté',
    ],
  },
];

export const PARTNER_VENDORS: PartnerVendor[] = [
  {
    id: 'v-1',
    name: 'Maison XENYX Haïti',
    specialty: 'Haute couture futuriste & maroquinerie',
    origin: 'Port-au-Prince, Haïti',
    status: 'Approuvé',
    productCount: 2,
    commissionModel: 'Maison principale',
  },
  {
    id: 'v-2',
    name: 'XENYX Lab Footwear',
    specialty: 'Chaussures carbone & silhouettes sculpturales',
    origin: 'Port-au-Prince / Studio international',
    status: 'Approuvé',
    productCount: 2,
    commissionModel: 'Studio interne',
  },
  {
    id: 'v-3',
    name: 'Atelier Chronos Prime',
    specialty: 'Horlogerie squelette & accessoires titane',
    origin: 'Partenaire certifié',
    status: 'Approuvé',
    productCount: 1,
    commissionModel: 'Accès limité aux commandes attribuées',
  },
  {
    id: 'v-4',
    name: 'Caraïbes Couture',
    specialty: 'Pièces techniques & capsules de saison',
    origin: 'Cap-Haïtien, Haïti',
    status: 'Vérification prévue',
    productCount: 1,
    commissionModel: 'Validation partenaire requise avant mise en ligne',
  },
];

export const INITIAL_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'post-1',
    author: 'Nadine M.',
    tier: 'INFINITY',
    topic: 'Nouveautés',
    title: 'Premières impressions sur la Veste Monolith Prime',
    body: 'La coupe épaulée et les finitions dorées discrètes créent un contraste saisissant. J’aimerais beaucoup voir une déclinaison longue pour la prochaine saison.',
    createdAt: '2026-12-17T18:30:00Z',
    likes: 18,
    reports: 0,
    comments: [
      {
        id: 'c-1',
        author: 'Roody L.',
        content: 'Une version manteau long serait exceptionnelle avec le sac Prism.',
        createdAt: '2026-12-18T09:15:00Z',
      },
    ],
  },
  {
    id: 'post-2',
    author: 'Olivier K.',
    tier: 'GOLD',
    topic: 'Idées',
    title: 'Packs numériques et fonds d’écran assortis aux drops',
    body: 'Proposer un fond d’écran 8K assorti à chaque nouvelle paire de sneakers ou montre renforcerait encore la cohérence entre la Boutique et le Digital Store.',
    createdAt: '2026-12-16T14:10:00Z',
    likes: 24,
    reports: 0,
    comments: [],
  },
  {
    id: 'post-3',
    author: 'Clara D.',
    tier: 'SILVER',
    topic: 'Expériences',
    title: 'Navigation fluide et conversion HTG / EUR très pratique',
    body: 'Pouvoir comparer immédiatement les prix en gourdes haïtiennes, euros et dollars depuis l’icône globe facilite vraiment les commandes internationales.',
    createdAt: '2026-12-15T20:45:00Z',
    likes: 11,
    reports: 0,
    comments: [],
  },
];
