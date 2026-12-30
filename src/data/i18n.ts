import type { LanguageCode, PublicPageId } from '../types';

export interface LanguageMeta {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
  locale: string;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'fr', nativeName: 'Français', englishName: 'French', dir: 'ltr', locale: 'fr-FR' },
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr', locale: 'en-US' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr', locale: 'es-ES' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', dir: 'ltr', locale: 'pt-BR' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr', locale: 'de-DE' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', dir: 'ltr', locale: 'it-IT' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', dir: 'ltr', locale: 'nl-NL' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl', locale: 'ar-EG' },
  { code: 'zh', nativeName: '中文', englishName: 'Chinese', dir: 'ltr', locale: 'zh-CN' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', dir: 'ltr', locale: 'ja-JP' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', dir: 'ltr', locale: 'ko-KR' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', dir: 'ltr', locale: 'ru-RU' },
];

export interface TranslationDict {
  nav: Record<PublicPageId, string>;
  sloganMain: string;
  heroSubtitle: string;
  exploreShop: string;
  exploreDigital: string;
  featuredTitle: string;
  addToCart: string;
  viewDetails: string;
  cartTitle: string;
  emptyCart: string;
  checkout: string;
  languageLabel: string;
  currencyLabel: string;
  skipIntro: string;
}

const BASE_FR: TranslationDict = {
  nav: {
    home: 'Accueil',
    shop: 'Boutique',
    premium: 'Premium',
    platform: 'Plateforme',
    community: 'Communauté',
    digital: 'Digital Store',
    gifts: 'Mes cadeaux',
    account: 'Mon compte',
    contact: 'Nous contacter',
  },
  sloganMain: 'BEYOND LUXURY. BEYOND INFINITY.',
  heroSubtitle:
    'Maison futuriste internationale née en Haïti. Mode sculpturale, chaussures avant-gardistes, accessoires d’exception et créations numériques.',
  exploreShop: 'Explorer la Boutique',
  exploreDigital: 'Digital Store',
  featuredTitle: 'Sélection Signature',
  addToCart: 'Ajouter au panier',
  viewDetails: 'Voir la fiche',
  cartTitle: 'Votre Panier',
  emptyCart: 'Votre panier est actuellement vide.',
  checkout: 'Passer la commande',
  languageLabel: 'Langue',
  currencyLabel: 'Devise',
  skipIntro: 'Passer l’introduction',
};

const BASE_EN: TranslationDict = {
  nav: {
    home: 'Home',
    shop: 'Shop',
    premium: 'Premium',
    platform: 'Platform',
    community: 'Community',
    digital: 'Digital Store',
    gifts: 'My Gifts',
    account: 'Account',
    contact: 'Contact Us',
  },
  sloganMain: 'BEYOND LUXURY. BEYOND INFINITY.',
  heroSubtitle:
    'International futuristic fashion house founded in Haiti. Sculptural apparel, avant-garde footwear, luxury accessories, and digital creations.',
  exploreShop: 'Explore Shop',
  exploreDigital: 'Digital Store',
  featuredTitle: 'Signature Selection',
  addToCart: 'Add to cart',
  viewDetails: 'View details',
  cartTitle: 'Your Bag',
  emptyCart: 'Your shopping bag is currently empty.',
  checkout: 'Proceed to checkout',
  languageLabel: 'Language',
  currencyLabel: 'Currency',
  skipIntro: 'Skip intro',
};

const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  fr: BASE_FR,
  en: BASE_EN,
  es: {
    ...BASE_EN,
    nav: {
      home: 'Inicio',
      shop: 'Tienda',
      premium: 'Premium',
      platform: 'Plataforma',
      community: 'Comunidad',
      digital: 'Digital Store',
      gifts: 'Mis regalos',
      account: 'Mi cuenta',
      contact: 'Contacto',
    },
    heroSubtitle:
      'Casa futurista internacional fundada en Haití. Ropa escultórica, calzado vanguardista, accesorios de lujo y creaciones digitales.',
    exploreShop: 'Explorar Tienda',
    featuredTitle: 'Selección Signature',
    addToCart: 'Añadir al carrito',
    viewDetails: 'Ver detalles',
    cartTitle: 'Tu Bolsa',
    emptyCart: 'Tu carrito está vacío actualmente.',
    checkout: 'Finalizar pedido',
    languageLabel: 'Idioma',
    currencyLabel: 'Moneda',
    skipIntro: 'Saltar intro',
  },
  pt: {
    ...BASE_EN,
    nav: {
      home: 'Início',
      shop: 'Loja',
      premium: 'Premium',
      platform: 'Plataforma',
      community: 'Comunidade',
      digital: 'Digital Store',
      gifts: 'Meus presentes',
      account: 'Minha conta',
      contact: 'Contato',
    },
    heroSubtitle:
      'Casa futurista internacional fundada no Haiti. Moda escultural, calçados de vanguarda, acessórios de luxo e criações digitais.',
    exploreShop: 'Explorar Loja',
    featuredTitle: 'Seleção Signature',
    addToCart: 'Adicionar ao carrinho',
    viewDetails: 'Ver detalhes',
    cartTitle: 'Seu Carrinho',
    emptyCart: 'Seu carrinho está vazio.',
    checkout: 'Finalizar pedido',
    languageLabel: 'Idioma',
    currencyLabel: 'Moeda',
    skipIntro: 'Pular introdução',
  },
  de: {
    ...BASE_EN,
    nav: {
      home: 'Start',
      shop: 'Shop',
      premium: 'Premium',
      platform: 'Plattform',
      community: 'Community',
      digital: 'Digital Store',
      gifts: 'Meine Geschenke',
      account: 'Mein Konto',
      contact: 'Kontakt',
    },
    heroSubtitle:
      'Internationales futuristisches Modehaus aus Haiti. Skulpturale Kleidung, avantgardistische Schuhe, Luxus-Accessoires und digitale Kreationen.',
    exploreShop: 'Shop entdecken',
    featuredTitle: 'Signature Auswahl',
    addToCart: 'In den Warenkorb',
    viewDetails: 'Details ansehen',
    cartTitle: 'Warenkorb',
    emptyCart: 'Ihr Warenkorb ist derzeit leer.',
    checkout: 'Zur Kasse',
    languageLabel: 'Sprache',
    currencyLabel: 'Währung',
    skipIntro: 'Intro überspringen',
  },
  it: {
    ...BASE_EN,
    nav: {
      home: 'Home',
      shop: 'Boutique',
      premium: 'Premium',
      platform: 'Piattaforma',
      community: 'Community',
      digital: 'Digital Store',
      gifts: 'I miei regali',
      account: 'Account',
      contact: 'Contatti',
    },
    heroSubtitle:
      'Maison futuristica internazionale fondata ad Haiti. Abbigliamento scultoreo, calzature d’avanguardia, accessori e creazioni digitali.',
    exploreShop: 'Esplora Boutique',
    addToCart: 'Aggiungi al carrello',
    cartTitle: 'Carrello',
    checkout: 'Procedi all’ordine',
    languageLabel: 'Lingua',
    currencyLabel: 'Valuta',
    skipIntro: 'Salta intro',
  },
  nl: {
    ...BASE_EN,
    nav: {
      home: 'Home',
      shop: 'Winkel',
      premium: 'Premium',
      platform: 'Platform',
      community: 'Community',
      digital: 'Digital Store',
      gifts: 'Mijn cadeaus',
      account: 'Account',
      contact: 'Contact',
    },
    exploreShop: 'Ontdek Winkel',
    addToCart: 'In winkelwagen',
    cartTitle: 'Winkelwagen',
    checkout: 'Afrekenen',
    languageLabel: 'Taal',
    currencyLabel: 'Valuta',
    skipIntro: 'Intro overslaan',
  },
  ar: {
    ...BASE_EN,
    nav: {
      home: 'الرئيسية',
      shop: 'المتجر',
      premium: 'بريميوم',
      platform: 'المنصة',
      community: 'المجتمع',
      digital: 'Digital Store',
      gifts: 'هداياي',
      account: 'حسابي',
      contact: 'اتصل بنا',
    },
    heroSubtitle:
      'دار أزياء مستقبلية دولية تأسست في هايتي. ملابس فنية، أحذية مبتكرة، إكسسوارات فاخرة وإبداعات رقمية.',
    exploreShop: 'استكشف المتجر',
    featuredTitle: 'المجموعة المختارة',
    addToCart: 'أضف إلى السلة',
    viewDetails: 'عرض التفاصيل',
    cartTitle: 'سلة التسوق',
    emptyCart: 'سلة التسوق فارغة حالياً.',
    checkout: 'إتمام الطلب',
    languageLabel: 'اللغة',
    currencyLabel: 'العملة',
    skipIntro: 'تخطي المقدمة',
  },
  zh: {
    ...BASE_EN,
    nav: {
      home: '首页',
      shop: '精品店',
      premium: '尊享会员',
      platform: '平台',
      community: '社区',
      digital: 'Digital Store',
      gifts: '我的礼物',
      account: '我的账户',
      contact: '联系我们',
    },
    heroSubtitle: '创立于海地的国际未来主义奢华时尚品牌。雕塑感服饰、先锋鞋履、奢华配饰与数字藏品。',
    exploreShop: '探索精品店',
    addToCart: '加入购物袋',
    viewDetails: '查看详情',
    cartTitle: '购物袋',
    checkout: '提交订单',
    languageLabel: '语言',
    currencyLabel: '货币',
    skipIntro: '跳过片头',
  },
  ja: {
    ...BASE_EN,
    nav: {
      home: 'ホーム',
      shop: 'ショップ',
      premium: 'プレミアム',
      platform: 'プラットフォーム',
      community: 'コミュニティ',
      digital: 'Digital Store',
      gifts: 'ギフト',
      account: 'アカウント',
      contact: 'お問い合わせ',
    },
    heroSubtitle: 'ハイチ発の国際的フューチャリスティック・ラグジュアリーメゾン。アパレル、フットウェア、アクセサリー、デジタルクリエイション。',
    exploreShop: 'ショップを見る',
    addToCart: 'カートに追加',
    viewDetails: '詳細を見る',
    cartTitle: 'ショッピングバッグ',
    checkout: '注文に進む',
    languageLabel: '言語',
    currencyLabel: '通貨',
    skipIntro: 'イントロをスキップ',
  },
  ko: {
    ...BASE_EN,
    nav: {
      home: '홈',
      shop: '스토어',
      premium: '프리미엄',
      platform: '플랫폼',
      community: '커뮤니티',
      digital: 'Digital Store',
      gifts: '내 선물',
      account: '내 계정',
      contact: '문의하기',
    },
    exploreShop: '스토어 둘러보기',
    addToCart: '장바구니 담기',
    viewDetails: '상세 보기',
    cartTitle: '장바구니',
    checkout: '주문하기',
    languageLabel: '언어',
    currencyLabel: '통화',
    skipIntro: '인트로 건너뛰기',
  },
  ru: {
    ...BASE_EN,
    nav: {
      home: 'Главная',
      shop: 'Бутик',
      premium: 'Премиум',
      platform: 'Платформа',
      community: 'Сообщество',
      digital: 'Digital Store',
      gifts: 'Мои подарки',
      account: 'Аккаунт',
      contact: 'Контакты',
    },
    exploreShop: 'Открыть бутик',
    addToCart: 'В корзину',
    viewDetails: 'Подробнее',
    cartTitle: 'Корзина',
    checkout: 'Оформить заказ',
    languageLabel: 'Язык',
    currencyLabel: 'Валюта',
    skipIntro: 'Пропустить интро',
  },
};

export function getTranslations(lang: LanguageCode): TranslationDict {
  return TRANSLATIONS[lang] ?? BASE_FR;
}

export function getLanguageMeta(lang: LanguageCode): LanguageMeta {
  return SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0];
}
