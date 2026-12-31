export type Lang = 'bn' | 'en';
export type CategoryId = 'all' | 'audio' | 'laptops' | 'phones' | 'wearables' | 'accessories';

export interface ProductColor {
  id: string;
  bn: string;
  en: string;
}

export interface ProductReview {
  author: { bn: string; en: string };
  rating: string;
  text: { bn: string; en: string };
}

export interface SpecRow {
  label: { bn: string; en: string };
  value: string;
}

export interface GalleryItem {
  src: string;
  fallbackSrc?: string;
  alt: string;
}

export interface Product {
  id: string;
  category: Exclude<CategoryId, 'all'>;
  sku: string;
  brandTag: string;
  price: number;
  oldPrice: number;
  inStock: boolean;
  rating: string;
  reviewCount: number;
  img: string;
  fallbackImg?: string;
  gallery: GalleryItem[];
  colors: ProductColor[];
  bn: {
    name: string;
    mobileName: string;
    short: string;
    mobileShort: string;
    breadcrumbCat: string;
    desc: string;
    summary: string;
  };
  en: {
    name: string;
    mobileName: string;
    short: string;
    mobileShort: string;
    breadcrumbCat: string;
    desc: string;
    summary: string;
  };
  specs: SpecRow[];
  reviews: ProductReview[];
}

export interface CategoryItem {
  id: CategoryId;
  bn: string;
  mobileBn: string;
  en: string;
  mobileEn: string;
}

export interface CartItem {
  productId: string;
  colorId: string;
  qty: number;
}

export const HERO_IMAGE =
  'https://lh3.googleusercontent.com/aida/ALJJyrA6WBiXYJhiiwuzAJeVIwORVzWJfXYJ703g8SNMTOEMC9HpOSAb6CaQNGj4Cio_m-lbp9L49uoNKq3gRRA5qswZvHUJzbT5gCTaYhotRPX6_v8ybU0hTkrWL-tVxtga-ByOpK9DATVa_I8f8fGQooOPLRxRUfwieGMVYaXGMfM6JY_dChTN88IWwGoLW8gx6qTVUZQMuGr5asy83jpycLX1qrgXaYdOVUec_Y2kzqNnjp0tPhjlNJnxkw';

export const DELIVERY_FEE = 60;

export const CATEGORIES: CategoryItem[] = [
  { id: 'all', bn: 'সব পণ্য', mobileBn: 'সব', en: 'All Products', mobileEn: 'All' },
  { id: 'audio', bn: 'অডিও', mobileBn: 'অডিও', en: 'Audio', mobileEn: 'Audio' },
  { id: 'laptops', bn: 'ল্যাপটপ', mobileBn: 'ল্যাপটপ', en: 'Laptops', mobileEn: 'Laptops' },
  { id: 'phones', bn: 'স্মার্টফোন', mobileBn: 'ফোন', en: 'Smartphones', mobileEn: 'Phones' },
  { id: 'wearables', bn: 'স্মার্টওয়াচ', mobileBn: 'ওয়াচ', en: 'Wearables', mobileEn: 'Watches' },
  { id: 'accessories', bn: 'অ্যাক্সেসরিজ', mobileBn: 'অ্যাক্সেসরিজ', en: 'Accessories', mobileEn: 'Gear' },
];

export const PRODUCTS: Product[] = [
  {
    id: 'xm5',
    category: 'audio',
    sku: 'SNY-XM5-BLK',
    brandTag: 'Sony Official',
    price: 34900,
    oldPrice: 38500,
    inStock: true,
    rating: '4.9',
    reviewCount: 128,
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrC1Zu2QCGMtpL7o-J469mqwOC9e-ovlkgkGauHYbqgldZERMdsUlPqSCoGpxandm_2rNKx7HSJmmoZ-zUy1DRStJ02w8ONXAMRAh-R1Qt1JoBGgq4qEGo8wey2pxGOB6bFJBEpJRcwQ96WdE2G_5_CVjDFOkbzYowwGXzxqChx6yDjpPm1aTrN_t9ria8spOuQcvhO04uZx8HO6aXCyTSgHwigu8oZbvXNkkt8nTDT0U5Rt4p7OevOhPj4',
    gallery: [
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrC1Zu2QCGMtpL7o-J469mqwOC9e-ovlkgkGauHYbqgldZERMdsUlPqSCoGpxandm_2rNKx7HSJmmoZ-zUy1DRStJ02w8ONXAMRAh-R1Qt1JoBGgq4qEGo8wey2pxGOB6bFJBEpJRcwQ96WdE2G_5_CVjDFOkbzYowwGXzxqChx6yDjpPm1aTrN_t9ria8spOuQcvhO04uZx8HO6aXCyTSgHwigu8oZbvXNkkt8nTDT0U5Rt4p7OevOhPj4',
        alt: 'Sony WH-1000XM5 front studio view',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrA6WBiXYJhiiwuzAJeVIwORVzWJfXYJ703g8SNMTOEMC9HpOSAb6CaQNGj4Cio_m-lbp9L49uoNKq3gRRA5qswZvHUJzbT5gCTaYhotRPX6_v8ybU0hTkrWL-tVxtga-ByOpK9DATVa_I8f8fGQooOPLRxRUfwieGMVYaXGMfM6JY_dChTN88IWwGoLW8gx6qTVUZQMuGr5asy83jpycLX1qrgXaYdOVUec_Y2kzqNnjp0tPhjlNJnxkw',
        alt: 'Desk lifestyle setup view',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrDe6byTpDKEEmeWGl89J7OKXfeyLn2lS5x_uxIpLBk9u3y644OUQihVI_VDtbdbrQ0eOC3opN9mtkssyOpZy4Ypb3yUDTXP5wHPlhIGO3j_sHCRUD1J_fZbkX4Vsic67y3x5xXdb_adezFVlwEgX-lL6m00fKDhjWeBW0P0qTrB5qCl1PEGu39y9YM3L8W7QjlK-6U9njuQVr8LHH6Rx7iw6oFABuUqqDZvozE760KE-9muZvSCbA',
        alt: 'Companion audio gear view',
      },
    ],
    colors: [
      { id: 'matte-black', bn: 'ম্যাট ব্ল্যাক', en: 'Matte Black' },
      { id: 'platinum-silver', bn: 'প্ল্যাটিনাম সিলভার', en: 'Platinum Silver' },
      { id: 'midnight-blue', bn: 'মিডনাইট ব্লু', en: 'Midnight Blue' },
    ],
    bn: {
      name: 'Sony WH-1000XM5 হেডফোন',
      mobileName: 'Sony WH-1000XM5 হেডফোন',
      short: 'অ্যাক্টিভ নয়েজ ক্যানসেলিং • ৩০ ঘণ্টা ব্যাটারি',
      mobileShort: 'ANC • ৩০ ঘণ্টা ব্যাটারি',
      breadcrumbCat: 'অডিও ও হেডফোন',
      desc: 'ইন্ডাস্ট্রি-লিডিং নয়েজ ক্যানসেলেশন, ক্রিস্টাল ক্লিয়ার কল কোয়ালিটি এবং আল্ট্রা-সফট লেদার ইয়ারকাপ।',
      summary: 'অষ্টম-জেনারেশনের ডুয়াল প্রসেসর ও ৮টি মাইক্রোফোনের সাহায্যে ইন্ডাস্ট্রি-লিডিং নয়েজ ক্যানসেলেশন। এক চার্জে ৩০ ঘণ্টা ব্যাটারি এবং মাল্টিপয়েন্ট ব্লুটুথ কানেক্টিভিটি।',
    },
    en: {
      name: 'Sony WH-1000XM5 Headphones',
      mobileName: 'Sony WH-1000XM5 Headphones',
      short: 'Active Noise Canceling • 30h Battery',
      mobileShort: 'ANC • 30h Battery',
      breadcrumbCat: 'Audio & Headphones',
      desc: 'Industry-leading multi-microphone noise cancellation, crystal-clear calls, and lightweight comfort.',
      summary: 'Industry-leading noise cancellation powered by dual processors and 8 microphones. Enjoy 30 hours of battery life and seamless multipoint Bluetooth pairing.',
    },
    specs: [
      { label: { bn: 'ড্রাইভার ইউনিট', en: 'Driver Unit' }, value: '30mm Carbon Fiber' },
      { label: { bn: 'নয়েজ ক্যানসেলেশন', en: 'Noise Cancellation' }, value: 'Dual Processor QN1 + V1 (8 Mics)' },
      { label: { bn: 'ব্যাটারি লাইফ', en: 'Battery Life' }, value: '30 hrs (ANC On) / 40 hrs (Off)' },
      { label: { bn: 'ব্লুটুথ ও কোডেক', en: 'Bluetooth & Codecs' }, value: 'Bluetooth 5.2 • LDAC, AAC, SBC' },
      { label: { bn: 'ফাস্ট চার্জিং', en: 'Fast Charging' }, value: 'USB-C PD (3 min = 3 hrs)' },
      { label: { bn: 'ওজন', en: 'Weight' }, value: '250g (Foldable Carry Case)' },
    ],
    reviews: [
      {
        author: { bn: 'রাফিউজ্জামান, ঢাকা', en: 'Rafiuzzaman, Dhaka' },
        rating: '5.0',
        text: {
          bn: 'ট্রাফিক ও অফিসের কোলাহল পুরোপুরি বন্ধ করে দেয়। একদিনের মধ্যেই ডেলিভারি পেয়েছি।',
          en: 'Completely blocks out Dhaka traffic and office noise. Delivered within 24 hours.',
        },
      },
      {
        author: { bn: 'নুসরাত জাহান, চট্টগ্রাম', en: 'Nusrat Jahan, Chattogram' },
        rating: '5.0',
        text: {
          bn: 'অরিজিনাল সিলড বক্স এবং সাউন্ড কোয়ালিটি অসাধারণ। মাল্টিপয়েন্ট ফিচার খুব কাজের।',
          en: 'Authentic sealed box with crystal-clear sound. Multipoint switching works effortlessly.',
        },
      },
      {
        author: { bn: 'সাকিব হাসান, সিলেট', en: 'Sakib Hasan, Sylhet' },
        rating: '4.8',
        text: {
          bn: 'দীর্ঘ সময় পরে থাকলেও কানে ব্যথা হয় না। ব্যাটারি ব্যাকআপ সত্যিই চমৎকার।',
          en: 'Super comfortable even after 6 hours of work, and the battery lasts all week.',
        },
      },
    ],
  },
  {
    id: 'macbook',
    category: 'laptops',
    sku: 'APL-MBA-M3-16',
    brandTag: 'Apple Official',
    price: 138000,
    oldPrice: 149000,
    inStock: true,
    rating: '4.9',
    reviewCount: 94,
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrAeDc0_jEihgJ-gG1NzYt98V2yC8SM068FC_2XWdWrL7OZN031qEHBipeuSGs11Hk6zWqjSmFMg1i8mhzB6ZytAWLCLmCA2J-XMq1_NcT4csUhRPc2sMwSjrw7NEjo3u-0kDbCrtzcG7j6K8zKZJTsW8kY1dt-nPF_LBd71t9UON9bCop1zEb-8C3F4gCwVgVx7z-PdmyQpfFCplm82lWK-jU_QCEGsiZrJCT3E3-tLcGgUTYi6',
    fallbackImg:
      'https://lh3.googleusercontent.com/aida/ALJJyrAI2PMWK8OVzTxbjDC9d2BpzyIb1gBbXLd6hGeQqkrMWy6IikMcy34wQuNQcuU_aVkl-mAWl9ZzNTeOOrk3HjpaxqJL7k72-QNOrC8TTfxByquclU7payXvr6Xm9NU7Nx41N3eAy-i3BwHeHqPREt-Yn-8jV0WmMIDYmVETZdEs2sLt38EAyr8TA5a_0DyXKngltTzNILpaZhhFR2H3yyCnD_9OUSliMmhFXWYIvLj-nZdv6cKL',
    gallery: [
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrAeDc0_jEihgJ-gG1NzYt98V2yC8SM068FC_2XWdWrL7OZN031qEHBipeuSGs11Hk6zWqjSmFMg1i8mhzB6ZytAWLCLmCA2J-XMq1_NcT4csUhRPc2sMwSjrw7NEjo3u-0kDbCrtzcG7j6K8zKZJTsW8kY1dt-nPF_LBd71t9UON9bCop1zEb-8C3F4gCwVgVx7z-PdmyQpfFCplm82lWK-jU_QCEGsiZrJCT3E3-tLcGgUTYi6',
        fallbackSrc:
          'https://lh3.googleusercontent.com/aida/ALJJyrAI2PMWK8OVzTxbjDC9d2BpzyIb1gBbXLd6hGeQqkrMWy6IikMcy34wQuNQcuU_aVkl-mAWl9ZzNTeOOrk3HjpaxqJL7k72-QNOrC8TTfxByquclU7payXvr6Xm9NU7Nx41N3eAy-i3BwHeHqPREt-Yn-8jV0WmMIDYmVETZdEs2sLt38EAyr8TA5a_0DyXKngltTzNILpaZhhFR2H3yyCnD_9OUSliMmhFXWYIvLj-nZdv6cKL',
        alt: 'MacBook Air M3 studio view',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrA6WBiXYJhiiwuzAJeVIwORVzWJfXYJ703g8SNMTOEMC9HpOSAb6CaQNGj4Cio_m-lbp9L49uoNKq3gRRA5qswZvHUJzbT5gCTaYhotRPX6_v8ybU0hTkrWL-tVxtga-ByOpK9DATVa_I8f8fGQooOPLRxRUfwieGMVYaXGMfM6JY_dChTN88IWwGoLW8gx6qTVUZQMuGr5asy83jpycLX1qrgXaYdOVUec_Y2kzqNnjp0tPhjlNJnxkw',
        alt: 'Workspace lifestyle view',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrAlS49cfsK0V97zNX-z7QTnw3DbDFMQriXsl3g9EkdfIJCvzoA6jhuYc99VIqyRFhtxDF1oEuYQK9pj1XFDyh2pfbJw2wBnZy5gfhNVhfibf_wwgGoPRxKB-CU-qS_F_pSEQoQtFp8LQteAFUTDk9OaJo0c5DGIsAmQmAcGXaeZoKw0F0YMH0WIl3OJNIJv3MEGDDI6QftfqLhscLYA4GnmljJu-0H1bfz5x9jR89SJE7YX1ofRRokc',
        fallbackSrc:
          'https://lh3.googleusercontent.com/aida/ALJJyrD5XAAZBXlY0wUFXqz0fDxfeZc1Wyt8foVDDoQR1_I_humt7lmHvi_jANSF1lItN5AHhzab8G_tAoXFSUMFCoyANEv6RZceMXrV3vpftE9m4U6mao6gFH3s3UjuR4wDNYuJfn0YrKtFtop07rCEeDHvf--5u2HBq7CYpRFExYP6arNm0oR-QmpvRSsAZFIHZNAZSBPAsOOLYEcwBIxqUAvlEC2M0a1D_EHlbPpDJTnD18r6vYGEl_Xt',
        alt: 'Companion desk keyboard',
      },
    ],
    colors: [
      { id: 'midnight', bn: 'মিডনাইট', en: 'Midnight' },
      { id: 'starlight', bn: 'স্টারলাইট', en: 'Starlight' },
      { id: 'space-gray', bn: 'স্পেস গ্রে', en: 'Space Gray' },
    ],
    bn: {
      name: 'MacBook Air M3 (13.6")',
      mobileName: 'MacBook Air M3 (13.6")',
      short: 'Apple M3 চিপ • ১৬GB RAM • ২৫৬GB SSD',
      mobileShort: 'M3 • ১৬GB • ২৫৬GB',
      breadcrumbCat: 'ল্যাপটপ',
      desc: 'সুপার-স্লিম অ্যালুমিনিয়াম বডি, ১৮ ঘণ্টা ব্যাটারি ব্যাকআপ এবং লিকুইড রেটিনা ডিসপ্লে।',
      summary: 'ফ্যানলেস নীরব ডিজাইনে শক্তিশালী Apple M3 চিপ, ১৬GB ইউনিফাইড মেমোরি এবং সারা দিনের ১৮ ঘণ্টা ব্যাটারি লাইফ—কাজ, কোডিং ও ক্রিয়েটিভ এডিটিংয়ের জন্য সেরা।',
    },
    en: {
      name: 'MacBook Air M3 (13.6")',
      mobileName: 'MacBook Air M3 (13.6")',
      short: 'Apple M3 Chip • 16GB RAM • 256GB SSD',
      mobileShort: 'M3 • 16GB • 256GB',
      breadcrumbCat: 'Laptops',
      desc: 'Ultra-thin aluminum chassis with 18-hour battery life and vivid Liquid Retina display.',
      summary: 'Silent fanless design powered by the Apple M3 chip with 16GB unified memory and all-day 18-hour battery life—built for engineering, writing, and creative work.',
    },
    specs: [
      { label: { bn: 'প্রসেসর চিপ', en: 'Chipset' }, value: 'Apple M3 (8-Core CPU / 8-Core GPU)' },
      { label: { bn: 'মেমোরি', en: 'Memory' }, value: '16GB Unified RAM' },
      { label: { bn: 'স্টোরেজ', en: 'Storage' }, value: '256GB NVMe SSD' },
      { label: { bn: 'ডিসপ্লে', en: 'Display' }, value: '13.6" Liquid Retina (500 nits)' },
      { label: { bn: 'ব্যাটারি লাইফ', en: 'Battery Life' }, value: 'Up to 18 Hours Video Playback' },
      { label: { bn: 'ওজন', en: 'Weight' }, value: '1.24 kg Aluminum Enclosure' },
    ],
    reviews: [
      {
        author: { bn: 'তাহমিদ করিম, ঢাকা', en: 'Tahmid Karim, Dhaka' },
        rating: '5.0',
        text: {
          bn: 'অফিশিয়াল সিরিয়াল ভেরিফাই করে নিয়েছি। ১৬GB RAM ভার্সনটি কোডিংয়ে অসাধারণ ফাস্ট।',
          en: 'Verified serial number straight out of the box. 16GB unified memory flies through builds.',
        },
      },
      {
        author: { bn: 'ফারজানা আক্তার, রাজশাহী', en: 'Farzana Akter, Rajshahi' },
        rating: '4.9',
        text: {
          bn: 'ব্যাটারি ব্যাকআপ সারাদিন অনায়াসে চলে। প্যাকিং খুব সুরক্ষিত ছিল।',
          en: 'Easily lasts a full workday without carrying a charger. Very secure packaging.',
        },
      },
      {
        author: { bn: 'মেহেদী হাসান, ঢাকা', en: 'Mehedi Hasan, Dhaka' },
        rating: '4.9',
        text: {
          bn: 'ডিসপ্লের কালার ও কিবোর্ড ফিল দারুণ। সময়মতো হোম ডেলিভারি পেয়েছি।',
          en: 'Gorgeous display calibration and comfortable keyboard. Arrived right on time.',
        },
      },
    ],
  },
  {
    id: 's24u',
    category: 'phones',
    sku: 'SAM-S24U-256',
    brandTag: 'Samsung Official',
    price: 124500,
    oldPrice: 136000,
    inStock: true,
    rating: '4.8',
    reviewCount: 112,
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrCVeTXrFZsfKIcuc6LsDrS4SB2P4TPS3GSjg9LzAd5ER1CphurD6P598CA8BKc58F9tU9yq5m-p_wmufLQI8CvZd41j6ulbyUum3m0w_CT21l31SDidjaai82I5DR-G9-EXSMXq779CvYBuccivHU7uGAVHRQElaBqHDauRTNFHSB595vGV_2LMUqHEXoCv8HtfmD9AuzPVtldjXAnYlTFQVPswPAKVyNtbQs8ZaLIJmxv5GcxNLE9SWA',
    gallery: [
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrCVeTXrFZsfKIcuc6LsDrS4SB2P4TPS3GSjg9LzAd5ER1CphurD6P598CA8BKc58F9tU9yq5m-p_wmufLQI8CvZd41j6ulbyUum3m0w_CT21l31SDidjaai82I5DR-G9-EXSMXq779CvYBuccivHU7uGAVHRQElaBqHDauRTNFHSB595vGV_2LMUqHEXoCv8HtfmD9AuzPVtldjXAnYlTFQVPswPAKVyNtbQs8ZaLIJmxv5GcxNLE9SWA',
        alt: 'Galaxy S24 Ultra studio view',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrA6WBiXYJhiiwuzAJeVIwORVzWJfXYJ703g8SNMTOEMC9HpOSAb6CaQNGj4Cio_m-lbp9L49uoNKq3gRRA5qswZvHUJzbT5gCTaYhotRPX6_v8ybU0hTkrWL-tVxtga-ByOpK9DATVa_I8f8fGQooOPLRxRUfwieGMVYaXGMfM6JY_dChTN88IWwGoLW8gx6qTVUZQMuGr5asy83jpycLX1qrgXaYdOVUec_Y2kzqNnjp0tPhjlNJnxkw',
        alt: 'Flagship desk lineup',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrDR79mfZ8KJfe8zUEpjDj97t8rpGDPtYT6Y6ReMai4xhfav9704kQwUv8JuROWTUeRLPJVMYV0Fh1BaMXqAP2JxiS6I0M7pk8ICZZgTKxNs9i44xwXzdtiMTq-ItDDBsvefPCSN9m4a6MhqVh6zGyJOfOcatEHB1_NKSdww_-e-ayrg90R8-XCoPXUrIZIJh-fmNYu0FH8GqPHRREhgmk9zjcY0LZz9YSx25gdk3GmliZC2A1a-i2jqlQ',
        alt: 'Companion smartwatch pairing',
      },
    ],
    colors: [
      { id: 'titanium-gray', bn: 'টাইটানিয়াম গ্রে', en: 'Titanium Gray' },
      { id: 'titanium-black', bn: 'টাইটানিয়াম ব্ল্যাক', en: 'Titanium Black' },
      { id: 'titanium-violet', bn: 'টাইটানিয়াম ভায়োলেট', en: 'Titanium Violet' },
    ],
    bn: {
      name: 'Galaxy S24 Ultra (12/256GB)',
      mobileName: 'Galaxy S24 Ultra',
      short: '২০০MP ক্যামেরা • টাইটানিয়াম ফ্রেম • S-Pen',
      mobileShort: '২০০MP • টাইটানিয়াম • S-Pen',
      breadcrumbCat: 'স্মার্টফোন',
      desc: 'স্ন্যাপড্রাগন ৮ জেন ৩ প্রসেসর, অ্যান্টি-রিফ্লেক্টিভ AMOLED ডিসপ্লে এবং বিল্ট-ইন S-Pen।',
      summary: 'প্রিমিয়াম টাইটানিয়াম ফ্রেম, ২০০MP কোয়াড টেলিফটো ক্যামেরা এবং ৬.৮" QHD+ অ্যান্টি-রিফ্লেক্টিভ ডিসপ্লেসহ ফ্ল্যাগশিপ পারফরম্যান্স ও বিল্ট-ইন S-Pen।',
    },
    en: {
      name: 'Galaxy S24 Ultra (12/256GB)',
      mobileName: 'Galaxy S24 Ultra',
      short: '200MP Camera • Titanium Frame • S-Pen',
      mobileShort: '200MP • Titanium • S-Pen',
      breadcrumbCat: 'Smartphones',
      desc: 'Powered by Snapdragon 8 Gen 3 with anti-reflective AMOLED display and integrated S-Pen.',
      summary: 'Titanium chassis housing a 200MP quad telephoto camera system, Snapdragon 8 Gen 3 performance, an anti-reflective 6.8" QHD+ AMOLED display, and built-in S-Pen.',
    },
    specs: [
      { label: { bn: 'প্রসেসর', en: 'Processor' }, value: 'Snapdragon 8 Gen 3 for Galaxy' },
      { label: { bn: 'ক্যামেরা', en: 'Camera System' }, value: '200MP Quad Telephoto (5x Optical)' },
      { label: { bn: 'ডিসপ্লে', en: 'Display' }, value: '6.8" QHD+ Dynamic AMOLED 120Hz' },
      { label: { bn: 'মেমোরি ও স্টোরেজ', en: 'RAM / Storage' }, value: '12GB LPDDR5X / 256GB UFS 4.0' },
      { label: { bn: 'ব্যাটারি ও চার্জ', en: 'Battery & Charge' }, value: '5000mAh • 45W Fast Charging' },
      { label: { bn: 'বিল্ড', en: 'Build' }, value: 'Titanium Frame • IP68 • S-Pen' },
    ],
    reviews: [
      {
        author: { bn: 'ইমরান হোসেন, ঢাকা', en: 'Imran Hossain, Dhaka' },
        rating: '5.0',
        text: {
          bn: 'দিনের আলোতে স্ক্রিনের অ্যান্টি-রিফ্লেক্টিভ কোটিং অবিশ্বাস্য ভালো কাজ করে।',
          en: 'The anti-reflective screen coating is incredible in bright Dhaka sunlight.',
        },
      },
      {
        author: { bn: 'সাদিয়া ইসলাম, খুলনা', en: 'Sadia Islam, Khulna' },
        rating: '4.8',
        text: {
          bn: 'জুম ক্যামেরার শার্পনেস এবং ব্যাটারি ব্যাকআপ দুই-ই দারুণ।',
          en: '5x optical zoom portraits look remarkably sharp, and battery easily covers a day and a half.',
        },
      },
      {
        author: { bn: 'আরিফুল ইসলাম, চট্টগ্রাম', en: 'Ariful Islam, Chattogram' },
        rating: '4.7',
        text: {
          bn: 'S-Pen দিয়ে দ্রুত নোট নেওয়ার সুবিধা কাজকে অনেক সহজ করেছে।',
          en: 'Quickly jotting down notes with the integrated S-Pen has become indispensable.',
        },
      },
    ],
  },
  {
    id: 'watch2',
    category: 'wearables',
    sku: 'PRJ-PW2-SLV',
    brandTag: 'Projukti Direct',
    price: 8990,
    oldPrice: 10500,
    inStock: true,
    rating: '4.7',
    reviewCount: 76,
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrDR79mfZ8KJfe8zUEpjDj97t8rpGDPtYT6Y6ReMai4xhfav9704kQwUv8JuROWTUeRLPJVMYV0Fh1BaMXqAP2JxiS6I0M7pk8ICZZgTKxNs9i44xwXzdtiMTq-ItDDBsvefPCSN9m4a6MhqVh6zGyJOfOcatEHB1_NKSdww_-e-ayrg90R8-XCoPXUrIZIJh-fmNYu0FH8GqPHRREhgmk9zjcY0LZz9YSx25gdk3GmliZC2A1a-i2jqlQ',
    gallery: [
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrDR79mfZ8KJfe8zUEpjDj97t8rpGDPtYT6Y6ReMai4xhfav9704kQwUv8JuROWTUeRLPJVMYV0Fh1BaMXqAP2JxiS6I0M7pk8ICZZgTKxNs9i44xwXzdtiMTq-ItDDBsvefPCSN9m4a6MhqVh6zGyJOfOcatEHB1_NKSdww_-e-ayrg90R8-XCoPXUrIZIJh-fmNYu0FH8GqPHRREhgmk9zjcY0LZz9YSx25gdk3GmliZC2A1a-i2jqlQ',
        alt: 'Projukti Pulse Watch 2 front view',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrCVeTXrFZsfKIcuc6LsDrS4SB2P4TPS3GSjg9LzAd5ER1CphurD6P598CA8BKc58F9tU9yq5m-p_wmufLQI8CvZd41j6ulbyUum3m0w_CT21l31SDidjaai82I5DR-G9-EXSMXq779CvYBuccivHU7uGAVHRQElaBqHDauRTNFHSB595vGV_2LMUqHEXoCv8HtfmD9AuzPVtldjXAnYlTFQVPswPAKVyNtbQs8ZaLIJmxv5GcxNLE9SWA',
        alt: 'Smartphone companion view',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrA6WBiXYJhiiwuzAJeVIwORVzWJfXYJ703g8SNMTOEMC9HpOSAb6CaQNGj4Cio_m-lbp9L49uoNKq3gRRA5qswZvHUJzbT5gCTaYhotRPX6_v8ybU0hTkrWL-tVxtga-ByOpK9DATVa_I8f8fGQooOPLRxRUfwieGMVYaXGMfM6JY_dChTN88IWwGoLW8gx6qTVUZQMuGr5asy83jpycLX1qrgXaYdOVUec_Y2kzqNnjp0tPhjlNJnxkw',
        alt: 'Lifestyle gear setup',
      },
    ],
    colors: [
      { id: 'obsidian-black', bn: 'অবসিডিয়ান ব্ল্যাক', en: 'Obsidian Black' },
      { id: 'brushed-silver', bn: 'ব্রাশড সিলভার', en: 'Brushed Silver' },
      { id: 'terracotta-band', bn: 'টেরাকোটা ব্যান্ড', en: 'Terracotta Band' },
    ],
    bn: {
      name: 'Projukti Pulse Watch 2',
      mobileName: 'Projukti Pulse Watch 2',
      short: 'AMOLED ডিসপ্লে • ব্লুটুথ কলিং • ১০ দিন ব্যাটারি',
      mobileShort: 'AMOLED • ১০ দিন ব্যাটারি',
      breadcrumbCat: 'স্মার্টওয়াচ',
      desc: 'হার্ট রেট, SpO2 মনিটরিং এবং ৫০+ স্পোর্টস মোডসহ প্রিমিয়াম স্টেইনলেস স্টিল বেজেল।',
      summary: 'ব্রাইট ১.৪৩" AMOLED ডিসপ্লে, ক্রিস্টাল ক্লিয়ার ব্লুটুথ কলিং, ৫ATM ওয়াটার রেজিস্ট্যান্স এবং এক চার্জে টানা ১০ দিনের ব্যাটারি ব্যাকআপ।',
    },
    en: {
      name: 'Projukti Pulse Watch 2',
      mobileName: 'Projukti Pulse Watch 2',
      short: 'AMOLED Display • BT Calling • 10d Battery',
      mobileShort: 'AMOLED • 10d Battery',
      breadcrumbCat: 'Wearables',
      desc: 'Precision health tracking with 24/7 heart rate, SpO2, and 50+ workout modes.',
      summary: 'Crisp 1.43" AMOLED display, stainless steel bezel, clear Bluetooth calling, 5ATM water resistance, and up to 10 days of reliable battery life.',
    },
    specs: [
      { label: { bn: 'ডিসপ্লে', en: 'Display' }, value: '1.43" AMOLED 60Hz (Always-On)' },
      { label: { bn: 'ওয়াটারপ্রুফ রেটিং', en: 'Water Resistance' }, value: '5ATM Certified (50m)' },
      { label: { bn: 'সেন্সর', en: 'Health Sensors' }, value: '24/7 Heart Rate, SpO2, Sleep' },
      { label: { bn: 'কলিং', en: 'Bluetooth Calling' }, value: 'Built-in Mic & Speaker (BT 5.3)' },
      { label: { bn: 'ব্যাটারি লাইফ', en: 'Battery Life' }, value: 'Up to 10 Days Typical Use' },
      { label: { bn: 'ফ্রেম', en: 'Chassis' }, value: 'Brushed Stainless Steel Bezel' },
    ],
    reviews: [
      {
        author: { bn: 'নাফিস আহমেদ, ঢাকা', en: 'Nafis Ahmed, Dhaka' },
        rating: '4.8',
        text: {
          bn: 'এই বাজেটে AMOLED স্ক্রিন ও ব্যাটারি ব্যাকআপ দুটোই চমৎকার।',
          en: 'At this price, both the sharp AMOLED screen and 9-day battery stand out.',
        },
      },
      {
        author: { bn: 'তানিয়া রহমান, সিলেট', en: 'Tania Rahman, Sylhet' },
        rating: '4.7',
        text: {
          bn: 'রানিং ও স্লিপ ট্র্যাকিং বেশ নির্ভুল। কল কোয়ালিটিও পরিষ্কার।',
          en: 'Accurate workout and sleep tracking, and callers hear me clearly.',
        },
      },
      {
        author: { bn: 'রাকিবুল হাসান, বগুড়া', en: 'Rakibul Hasan, Bogura' },
        rating: '4.6',
        text: {
          bn: 'হাতে দেখতে খুব প্রিমিয়াম লাগে, স্ট্র্যাপটিও নরম ও আরামদায়ক।',
          en: 'Looks much more premium on the wrist than expected, with a soft strap.',
        },
      },
    ],
  },
  {
    id: 'k2pro',
    category: 'accessories',
    sku: 'KCH-K2P-RED',
    brandTag: 'Keychron Official',
    price: 9500,
    oldPrice: 10800,
    inStock: true,
    rating: '4.8',
    reviewCount: 64,
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrAlS49cfsK0V97zNX-z7QTnw3DbDFMQriXsl3g9EkdfIJCvzoA6jhuYc99VIqyRFhtxDF1oEuYQK9pj1XFDyh2pfbJw2wBnZy5gfhNVhfibf_wwgGoPRxKB-CU-qS_F_pSEQoQtFp8LQteAFUTDk9OaJo0c5DGIsAmQmAcGXaeZoKw0F0YMH0WIl3OJNIJv3MEGDDI6QftfqLhscLYA4GnmljJu-0H1bfz5x9jR89SJE7YX1ofRRokc',
    fallbackImg:
      'https://lh3.googleusercontent.com/aida/ALJJyrD5XAAZBXlY0wUFXqz0fDxfeZc1Wyt8foVDDoQR1_I_humt7lmHvi_jANSF1lItN5AHhzab8G_tAoXFSUMFCoyANEv6RZceMXrV3vpftE9m4U6mao6gFH3s3UjuR4wDNYuJfn0YrKtFtop07rCEeDHvf--5u2HBq7CYpRFExYP6arNm0oR-QmpvRSsAZFIHZNAZSBPAsOOLYEcwBIxqUAvlEC2M0a1D_EHlbPpDJTnD18r6vYGEl_Xt',
    gallery: [
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrAlS49cfsK0V97zNX-z7QTnw3DbDFMQriXsl3g9EkdfIJCvzoA6jhuYc99VIqyRFhtxDF1oEuYQK9pj1XFDyh2pfbJw2wBnZy5gfhNVhfibf_wwgGoPRxKB-CU-qS_F_pSEQoQtFp8LQteAFUTDk9OaJo0c5DGIsAmQmAcGXaeZoKw0F0YMH0WIl3OJNIJv3MEGDDI6QftfqLhscLYA4GnmljJu-0H1bfz5x9jR89SJE7YX1ofRRokc',
        fallbackSrc:
          'https://lh3.googleusercontent.com/aida/ALJJyrD5XAAZBXlY0wUFXqz0fDxfeZc1Wyt8foVDDoQR1_I_humt7lmHvi_jANSF1lItN5AHhzab8G_tAoXFSUMFCoyANEv6RZceMXrV3vpftE9m4U6mao6gFH3s3UjuR4wDNYuJfn0YrKtFtop07rCEeDHvf--5u2HBq7CYpRFExYP6arNm0oR-QmpvRSsAZFIHZNAZSBPAsOOLYEcwBIxqUAvlEC2M0a1D_EHlbPpDJTnD18r6vYGEl_Xt',
        alt: 'Keychron K2 Pro 75% keyboard',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrA6WBiXYJhiiwuzAJeVIwORVzWJfXYJ703g8SNMTOEMC9HpOSAb6CaQNGj4Cio_m-lbp9L49uoNKq3gRRA5qswZvHUJzbT5gCTaYhotRPX6_v8ybU0hTkrWL-tVxtga-ByOpK9DATVa_I8f8fGQooOPLRxRUfwieGMVYaXGMfM6JY_dChTN88IWwGoLW8gx6qTVUZQMuGr5asy83jpycLX1qrgXaYdOVUec_Y2kzqNnjp0tPhjlNJnxkw',
        alt: 'Desk workflow setup',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrAeDc0_jEihgJ-gG1NzYt98V2yC8SM068FC_2XWdWrL7OZN031qEHBipeuSGs11Hk6zWqjSmFMg1i8mhzB6ZytAWLCLmCA2J-XMq1_NcT4csUhRPc2sMwSjrw7NEjo3u-0kDbCrtzcG7j6K8zKZJTsW8kY1dt-nPF_LBd71t9UON9bCop1zEb-8C3F4gCwVgVx7z-PdmyQpfFCplm82lWK-jU_QCEGsiZrJCT3E3-tLcGgUTYi6',
        fallbackSrc:
          'https://lh3.googleusercontent.com/aida/ALJJyrAI2PMWK8OVzTxbjDC9d2BpzyIb1gBbXLd6hGeQqkrMWy6IikMcy34wQuNQcuU_aVkl-mAWl9ZzNTeOOrk3HjpaxqJL7k72-QNOrC8TTfxByquclU7payXvr6Xm9NU7Nx41N3eAy-i3BwHeHqPREt-Yn-8jV0WmMIDYmVETZdEs2sLt38EAyr8TA5a_0DyXKngltTzNILpaZhhFR2H3yyCnD_9OUSliMmhFXWYIvLj-nZdv6cKL',
        alt: 'Laptop pairing view',
      },
    ],
    colors: [
      { id: 'red-switch', bn: 'গেটেরন রেড (লিনিয়ার)', en: 'Gateron Red (Linear)' },
      { id: 'brown-switch', bn: 'গেটেরন ব্রাউন (ট্যাকটাইল)', en: 'Gateron Brown (Tactile)' },
      { id: 'blue-switch', bn: 'গেটেরন ব্লু (ক্লিকি)', en: 'Gateron Blue (Clicky)' },
    ],
    bn: {
      name: 'Keychron K2 Pro 75% কিবোর্ড',
      mobileName: 'Keychron K2 Pro 75%',
      short: 'হট-সোয়াপেবল • Mac/Win • ওয়্যারলেস',
      mobileShort: 'হট-সোয়াপেবল • ওয়্যারলেস',
      breadcrumbCat: 'অ্যাক্সেসরিজ',
      desc: 'QMK/VIA প্রোগ্রামেবল PBT কিক্যাপ মেকানিক্যাল কিবোর্ড, কোডিং ও টাইপিংয়ের জন্য আদর্শ।',
      summary: 'কম্প্যাক্ট ৭৫% লেআউট, QMK/VIA কাস্টমাইজেশন, ডাবল-শট PBT কিক্যাপ এবং একসাথে ৩টি ডিভাইসের সাথে দ্রুত ব্লুটুথ সুইচিং সুবিধা।',
    },
    en: {
      name: 'Keychron K2 Pro 75% Keyboard',
      mobileName: 'Keychron K2 Pro 75%',
      short: 'Hot-Swappable • Mac/Win • Wireless',
      mobileShort: 'Hot-Swap • Wireless',
      breadcrumbCat: 'Accessories',
      desc: 'QMK/VIA programmable mechanical keyboard with double-shot PBT keycaps.',
      summary: 'Compact 75% layout with QMK/VIA remapping, hot-swappable Gateron switches, double-shot PBT keycaps, and effortless 3-device Bluetooth pairing.',
    },
    specs: [
      { label: { bn: 'লেআউট', en: 'Layout' }, value: '75% Compact (84 Keys)' },
      { label: { bn: 'সুইচ', en: 'Switches' }, value: 'Gateron Pro Hot-Swappable' },
      { label: { bn: 'কানেক্টিভিটি', en: 'Connectivity' }, value: 'Bluetooth 5.1 (3 Devices) + USB-C' },
      { label: { bn: 'কিক্যাপ', en: 'Keycaps' }, value: 'Double-Shot OSA PBT' },
      { label: { bn: 'সাপোর্ট', en: 'Compatibility' }, value: 'macOS, Windows & Linux (QMK/VIA)' },
      { label: { bn: 'ব্যাটারি', en: 'Battery' }, value: '4000mAh Rechargeable' },
    ],
    reviews: [
      {
        author: { bn: 'আশরাফুল আলম, ঢাকা', en: 'Ashraful Alam, Dhaka' },
        rating: '5.0',
        text: {
          bn: 'ম্যাক এবং উইন্ডোজ দুই পিসিতেই এক ক্লিকে সুইচ করা যায়। টাইপিং সাউন্ড খুব সুন্দর।',
          en: 'Seamless switching between my work Mac and desktop PC. Deep, clean acoustics.',
        },
      },
      {
        author: { bn: 'সৌরভ দাস, চট্টগ্রাম', en: 'Sourav Das, Chattogram' },
        rating: '4.7',
        text: {
          bn: 'বিল্ড কোয়ালিটি একদম সলিড, PBT কিক্যাপে আঙুলের ছাপ পড়ে না।',
          en: 'Rock-solid frame and matte PBT keycaps that stay clean after heavy typing.',
        },
      },
      {
        author: { bn: 'রাইসা হক, ঢাকা', en: 'Raisa Haque, Dhaka' },
        rating: '4.8',
        text: {
          bn: 'VIA দিয়ে শর্টকাট সেটআপ করা খুব সহজ। ডেভেলপারদের জন্য দারুণ।',
          en: 'Customizing macros in VIA took two minutes. Fantastic daily coding board.',
        },
      },
    ],
  },
  {
    id: 'eara',
    category: 'audio',
    sku: 'NTH-EARA-WHT',
    brandTag: 'Nothing Official',
    price: 11200,
    oldPrice: 12900,
    inStock: true,
    rating: '4.6',
    reviewCount: 89,
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrDe6byTpDKEEmeWGl89J7OKXfeyLn2lS5x_uxIpLBk9u3y644OUQihVI_VDtbdbrQ0eOC3opN9mtkssyOpZy4Ypb3yUDTXP5wHPlhIGO3j_sHCRUD1J_fZbkX4Vsic67y3x5xXdb_adezFVlwEgX-lL6m00fKDhjWeBW0P0qTrB5qCl1PEGu39y9YM3L8W7QjlK-6U9njuQVr8LHH6Rx7iw6oFABuUqqDZvozE760KE-9muZvSCbA',
    gallery: [
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrDe6byTpDKEEmeWGl89J7OKXfeyLn2lS5x_uxIpLBk9u3y644OUQihVI_VDtbdbrQ0eOC3opN9mtkssyOpZy4Ypb3yUDTXP5wHPlhIGO3j_sHCRUD1J_fZbkX4Vsic67y3x5xXdb_adezFVlwEgX-lL6m00fKDhjWeBW0P0qTrB5qCl1PEGu39y9YM3L8W7QjlK-6U9njuQVr8LHH6Rx7iw6oFABuUqqDZvozE760KE-9muZvSCbA',
        alt: 'Nothing Ear (a) studio view',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrC1Zu2QCGMtpL7o-J469mqwOC9e-ovlkgkGauHYbqgldZERMdsUlPqSCoGpxandm_2rNKx7HSJmmoZ-zUy1DRStJ02w8ONXAMRAh-R1Qt1JoBGgq4qEGo8wey2pxGOB6bFJBEpJRcwQ96WdE2G_5_CVjDFOkbzYowwGXzxqChx6yDjpPm1aTrN_t9ria8spOuQcvhO04uZx8HO6aXCyTSgHwigu8oZbvXNkkt8nTDT0U5Rt4p7OevOhPj4',
        alt: 'Audio lineup comparison',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrA6WBiXYJhiiwuzAJeVIwORVzWJfXYJ703g8SNMTOEMC9HpOSAb6CaQNGj4Cio_m-lbp9L49uoNKq3gRRA5qswZvHUJzbT5gCTaYhotRPX6_v8ybU0hTkrWL-tVxtga-ByOpK9DATVa_I8f8fGQooOPLRxRUfwieGMVYaXGMfM6JY_dChTN88IWwGoLW8gx6qTVUZQMuGr5asy83jpycLX1qrgXaYdOVUec_Y2kzqNnjp0tPhjlNJnxkw',
        alt: 'Workspace lifestyle setup',
      },
    ],
    colors: [
      { id: 'ceramic-white', bn: 'সেরামিক হোয়াইট', en: 'Ceramic White' },
      { id: 'obsidian-black', bn: 'ম্যাট ব্ল্যাক', en: 'Matte Black' },
      { id: 'signal-yellow', bn: 'সিগন্যাল ইয়েলো', en: 'Signal Yellow' },
    ],
    bn: {
      name: 'Nothing Ear (a) ANC ইয়ারবাডস',
      mobileName: 'Nothing Ear (a) ANC',
      short: '৪৫dB ANC • Hi-Res LDAC • ৪২.৫ ঘণ্টা',
      mobileShort: '৪৫dB ANC • ৪২.৫ ঘণ্টা',
      breadcrumbCat: 'অডিও ও ইয়ারবাডস',
      desc: 'স্মার্ট অ্যাক্টিভ নয়েজ ক্যানসেলেশন ও ডুয়াল ডিভাইস কানেকশনসহ স্টাইলিশ ট্রু-ওয়্যারলেস বাডস।',
      summary: 'পকেট-সাইজ ট্রান্সপারেন্ট কেসে ৪৫dB স্মার্ট নয়েজ ক্যানসেলেশন, Hi-Res LDAC অডিও এবং কেসসহ মোট ৪২.৫ ঘণ্টার প্লেব্যাক টাইম।',
    },
    en: {
      name: 'Nothing Ear (a) ANC Earbuds',
      mobileName: 'Nothing Ear (a) ANC',
      short: '45dB ANC • Hi-Res LDAC • 42.5h Total',
      mobileShort: '45dB ANC • 42.5h',
      breadcrumbCat: 'Audio & Earbuds',
      desc: 'Adaptive 45dB noise cancellation and dual-device pairing in a pocket-sized case.',
      summary: 'Adaptive 45dB active noise cancellation, Hi-Res LDAC streaming, dual-device pairing, and 42.5 hours of total listening time in a compact transparent case.',
    },
    specs: [
      { label: { bn: 'নয়েজ ক্যানসেলেশন', en: 'Active Noise Canceling' }, value: 'Up to 45dB Smart Adaptive' },
      { label: { bn: 'অডিও কোডেক', en: 'Audio Codecs' }, value: 'LDAC, AAC, SBC (Hi-Res)' },
      { label: { bn: 'প্লেব্যাক টাইম', en: 'Total Playtime' }, value: '42.5 hrs with Case (ANC Off)' },
      { label: { bn: 'ওয়াটারপ্রুফ', en: 'Durability' }, value: 'IP54 Buds / IPX2 Case' },
      { label: { bn: 'ফাস্ট চার্জ', en: 'Fast Charge' }, value: '10 min = 10 hrs Playback' },
      { label: { bn: 'ড্রাইভার', en: 'Driver' }, value: '11mm Dynamic Driver' },
    ],
    reviews: [
      {
        author: { bn: 'কামরুল হাসান, ঢাকা', en: 'Kamrul Hasan, Dhaka' },
        rating: '4.7',
        text: {
          bn: 'হালকা ও আরামদায়ক, যাতায়াতের সময় বাস বা রিকশার শব্দ অনেক কমে যায়।',
          en: 'Featherlight fit that cuts out daily commute rumble nicely.',
        },
      },
      {
        author: { bn: 'সামিরা চৌধুরী, সিলেট', en: 'Samira Chowdhury, Sylhet' },
        rating: '4.6',
        text: {
          bn: 'ডিজাইনটা দারুণ ইউনিক, LDAC মোডে বেস ও ভোকাল খুব পরিষ্কার শোনায়।',
          en: 'Distinctive transparent look and crisp vocals with LDAC turned on.',
        },
      },
      {
        author: { bn: 'রাহাত ইসলাম, ঢাকা', en: 'Rahat Islam, Dhaka' },
        rating: '4.5',
        text: {
          bn: 'একসাথে ফোন ও ল্যাপটপ কানেক্ট করা যায়—মিটিংয়ের জন্য পারফেক্ট।',
          en: 'Dual connection handles phone calls and laptop meetings smoothly.',
        },
      },
    ],
  },
  {
    id: 'emberton',
    category: 'audio',
    sku: 'MRS-EMB2-BLK',
    brandTag: 'Marshall Official',
    price: 18500,
    oldPrice: 21000,
    inStock: false,
    rating: '4.8',
    reviewCount: 52,
    img: 'https://lh3.googleusercontent.com/aida/ALJJyrDN30xiSyKp7NfwQU3EF5lb7btEKAq0HnArzO04vhJ8bakM9IATzawEkHnQMLLVIi4OPFhBgvjPCnaaMqOuOoYWLaQ0ks9Vn7KwJBuT_Up29TZutELlzUjD_t3I8xNR2KaJdgGGdlRHeFBNkkdb1_QKS840CAseDcWL5jv7rfRrG9jm0WEYcb19pqBKKy04UV9TTsZjcH3Gn5hSnXA9IzsGEUp10OW4a6dSbHXQm5ifzwGUy7Mudw',
    gallery: [
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrDN30xiSyKp7NfwQU3EF5lb7btEKAq0HnArzO04vhJ8bakM9IATzawEkHnQMLLVIi4OPFhBgvjPCnaaMqOuOoYWLaQ0ks9Vn7KwJBuT_Up29TZutELlzUjD_t3I8xNR2KaJdgGGdlRHeFBNkkdb1_QKS840CAseDcWL5jv7rfRrG9jm0WEYcb19pqBKKy04UV9TTsZjcH3Gn5hSnXA9IzsGEUp10OW4a6dSbHXQm5ifzwGUy7Mudw',
        alt: 'Marshall Emberton II speaker front view',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrC1Zu2QCGMtpL7o-J469mqwOC9e-ovlkgkGauHYbqgldZERMdsUlPqSCoGpxandm_2rNKx7HSJmmoZ-zUy1DRStJ02w8ONXAMRAh-R1Qt1JoBGgq4qEGo8wey2pxGOB6bFJBEpJRcwQ96WdE2G_5_CVjDFOkbzYowwGXzxqChx6yDjpPm1aTrN_t9ria8spOuQcvhO04uZx8HO6aXCyTSgHwigu8oZbvXNkkt8nTDT0U5Rt4p7OevOhPj4',
        alt: 'Audio companion lineup',
      },
      {
        src: 'https://lh3.googleusercontent.com/aida/ALJJyrA6WBiXYJhiiwuzAJeVIwORVzWJfXYJ703g8SNMTOEMC9HpOSAb6CaQNGj4Cio_m-lbp9L49uoNKq3gRRA5qswZvHUJzbT5gCTaYhotRPX6_v8ybU0hTkrWL-tVxtga-ByOpK9DATVa_I8f8fGQooOPLRxRUfwieGMVYaXGMfM6JY_dChTN88IWwGoLW8gx6qTVUZQMuGr5asy83jpycLX1qrgXaYdOVUec_Y2kzqNnjp0tPhjlNJnxkw',
        alt: 'Home studio shelf view',
      },
    ],
    colors: [
      { id: 'black-brass', bn: 'ব্ল্যাক ও ব্রাস', en: 'Black & Brass' },
      { id: 'cream', bn: 'ক্রিম', en: 'Cream' },
    ],
    bn: {
      name: 'Marshall Emberton II স্পিকার',
      mobileName: 'Marshall Emberton II',
      short: '৩৬০° সাউন্ড • IP67 ওয়াটারপ্রুফ • ৩০ ঘণ্টা',
      mobileShort: 'IP67 • ৩০ ঘণ্টা',
      breadcrumbCat: 'অডিও ও স্পিকার',
      desc: 'সিগনেচার স্টেরিও সাউন্ড ও রাগেড আউটডোর ডিজাইনসহ পোর্টেবল ব্লুটুথ স্পিকার।',
      summary: 'ট্রু স্টেরিওফোনিক ৩৬০° সাউন্ড, IP67 ধুলা ও পানি প্রতিরোধী ডিজাইন এবং এক চার্জে ৩০ ঘণ্টার বেশি পোর্টেবল প্লেটাইম। পরবর্তী স্টক শীঘ্রই আসছে।',
    },
    en: {
      name: 'Marshall Emberton II Speaker',
      mobileName: 'Marshall Emberton II',
      short: '360° Sound • IP67 Waterproof • 30h',
      mobileShort: 'IP67 • 30h',
      breadcrumbCat: 'Audio & Speakers',
      desc: 'Rich, multi-directional True Stereophonic sound in a rugged IP67 portable frame.',
      summary: 'True Stereophonic 360° sound packed inside a rugged IP67 dust- and water-resistant shell with over 30 hours of portable playtime. Next restock arriving soon.',
    },
    specs: [
      { label: { bn: 'অ্যাম্প্লিফায়ার', en: 'Power Output' }, value: '2x 10W Class D Amplifiers' },
      { label: { bn: 'প্রোটেকশন', en: 'Protection' }, value: 'IP67 Dust & Waterproof' },
      { label: { bn: 'ব্যাটারি লাইফ', en: 'Battery Life' }, value: '30+ Hours Portable Playtime' },
      { label: { bn: 'চার্জিং', en: 'Charging' }, value: 'USB-C Fast Charge (20m = 4h)' },
      { label: { bn: 'স্ট্যাক মোড', en: 'Multi-Speaker' }, value: 'Marshall Stack Mode Supported' },
      { label: { bn: 'ওজন', en: 'Weight' }, value: '0.7 kg Compact Chassis' },
    ],
    reviews: [
      {
        author: { bn: 'জাহিদুল ইসলাম, ঢাকা', en: 'Zahidul Islam, Dhaka' },
        rating: '5.0',
        text: {
          bn: 'ছোট আকারের হলেও ঘরের প্রতিটি কোণায় অসাধারণ ভরপুর সাউন্ড দেয়।',
          en: 'Surprisingly room-filling 360° sound for a speaker this compact.',
        },
      },
      {
        author: { bn: 'অর্পা ব্যানার্জি, চট্টগ্রাম', en: 'Orpa Banerjee, Chattogram' },
        rating: '4.8',
        text: {
          bn: 'ভ্রমণ ও কক্সবাজার ট্রিপে দারুণ পারফর্ম করেছে। ব্যাটারি ফুরায়ই না!',
          en: 'Took it on a weekend coastal trip—handled sand and water effortlessly.',
        },
      },
      {
        author: { bn: 'ফাহিম আহমেদ, ঢাকা', en: 'Fahim Ahmed, Dhaka' },
        rating: '4.7',
        text: {
          bn: 'ব্ল্যাক ও ব্রাস ফিনিশটি টেবিলের ওপর দারুণ ক্লাসিক লুক দেয়।',
          en: 'Classic brass grille looks sharp on any bookshelf or desk.',
        },
      },
    ],
  },
];

export const I18N = {
  bn: {
    promoBar: 'সারা বাংলাদেশে ৪৮ ঘণ্টায় ফাস্ট ডেলিভারি • প্রতিটি পণ্যে ১২ মাসের অফিশিয়াল ওয়ারেন্টি',
    hotline: 'হটলাইন:',
    brandName: 'প্রযুক্তি',
    brandSub: 'Projukti',
    searchPlaceholder: 'পণ্য খুঁজুন (যেমন: Sony, MacBook, Galaxy)...',
    cartBtn: 'কার্ট',
    addedToast: 'কার্টে যোগ হয়েছে',
    heroBadge: 'নতুন কালেকশন ২০২৬',
    heroTitle: 'আপনার প্রতিদিনের প্রযুক্তিতে আনুন নতুন গতি',
    heroDesc: 'যাচাইকৃত অরিজিনাল গ্যাজেট, অফিসিয়াল ব্র্যান্ড ওয়ারেন্টি এবং ঢাকায় ২৪ ঘণ্টায় এক্সপ্রেস হোম ডেলিভারি।',
    heroDescMobile: 'অরিজিনাল গ্যাজেট, অফিসিয়াল ওয়ারেন্টি ও ঢাকায় ২৪ ঘণ্টায় ডেলিভারি।',
    heroCta: 'কালেকশন দেখুন',
    heroSecondaryCta: 'বেস্ট সেলার',
    catalogTitle: 'জনপ্রিয় ইলেকট্রনিক্স',
    catalogTitleMobile: 'জনপ্রিয় পণ্য',
    catalogSubtitle: 'দাম, স্টক ও ক্যাটাগরি অনুযায়ী সহজেই বেছে নিন আপনার পছন্দের ডিভাইস',
    priceLabel: 'দাম:',
    priceAll: 'সব দাম',
    priceUnder15: '৳১৫,০০০ এর নিচে',
    price15to50: '৳১৫,০০০ - ৳৫০,০০০',
    priceAbove50: '৳৫০,০০০ এর বেশি',
    inStockOnly: 'শুধু স্টকে আছে',
    sortLabel: 'সাজান:',
    sortFeatured: 'জনপ্রিয়',
    sortAsc: 'কম থেকে বেশি দাম',
    sortAscMobile: 'দাম: কম→বেশি',
    sortDesc: 'বেশি থেকে কম দাম',
    sortDescMobile: 'দাম: বেশি→কম',
    inStock: 'স্টকে আছে',
    outOfStock: 'স্টক শেষ',
    inStockBadge: 'স্টকে আছে',
    outOfStockBadge: 'স্টক শেষ',
    detailsBtn: 'বিস্তারিত',
    addToCart: 'কার্টে যোগ করুন',
    addToCartShort: 'যোগ করুন',
    buyNow: 'এখনই অর্ডার করুন',
    buyNowShort: 'অর্ডার করুন',
    emptyTitle: 'কোনো পণ্য পাওয়া যায়নি',
    emptyDesc: 'অন্য কোনো কি-ওয়ার্ড বা ফিল্টার দিয়ে আবার চেষ্টা করুন।',
    resetBtn: 'ফিল্টার রিসেট করুন',
    trust1Title: '১০০% অরিজিনাল',
    trust1Desc: 'প্রতিটি পণ্যে সিরিয়াল ভেরিফাইড ও অফিসিয়াল ব্র্যান্ড ওয়ারেন্টি।',
    trust2Title: 'দ্রুত ডেলিভারি',
    trust2Desc: 'ঢাকায় ২৪ ঘণ্টায় এবং সারাদেশে ৪৮ ঘণ্টায় সুরক্ষিত হোম ডেলিভারি।',
    trust3Title: 'নিরাপদ পেমেন্ট',
    trust3Desc: 'ক্যাশ অন ডেলিভারি, বিকাশ এবং নগদের মাধ্যমে ঝামেলামুক্ত পেমেন্ট।',
    footerBrand: 'প্রযুক্তি | Projukti',
    footerBrandMobile: 'প্রযুক্তি',
    footerAddr: 'বনানী, ঢাকা ১২১৩',
    footerCopy: '© ২০২৬ প্রযুক্তি ইলেকট্রনিক্স। সর্বস্বত্ব সংরক্ষিত।',
    backToShop: 'সব পণ্যে ফিরে যান',
    breadHome: 'হোম',
    reviewsWord: 'টি রিভিউ',
    saveWord: 'সাশ্রয়',
    colorLabel: 'কালার / ভ্যারিয়েন্ট নির্বাচন করুন',
    colorLabelShort: 'ভ্যারিয়েন্ট',
    assure1: '২৪ ঘণ্টায় ডেলিভারি',
    assure2: '১২ মাসের ওয়ারেন্টি',
    assure3: '৭ দিনে রিটার্ন',
    tabSpecs: 'স্পেসিফিকেশন',
    tabSpecsMobile: 'স্পেক্স',
    tabReviews: 'ক্রেতাদের রিভিউ',
    tabReviewsMobile: 'রিভিউ',
    tabWarranty: 'ওয়ারেন্টি ও ডেলিভারি',
    tabWarrantyMobile: 'ওয়ারেন্টি',
    war1: 'প্রতিটি ডিভাইসের সাথে ১২ মাসের অফিসিয়াল ব্র্যান্ড ওয়ারেন্টি ও ইনভয়েস প্রদান করা হয়।',
    war2: 'ঢাকা সিটির ভেতরে ২৪ ঘণ্টায় এবং ঢাকার বাইরে ৪৮ ঘণ্টায় কুরিয়ারের মাধ্যমে হোম ডেলিভারি।',
    war3: 'ম্যানুফ্যাকচারিং ত্রুটি থাকলে ডেলিভারির ৭ দিনের মধ্যে সহজ রিপ্লেসমেন্ট সুবিধা।',
    relatedTitle: 'আরও কিছু পছন্দের পণ্য',
    cartTitle: 'আপনার শপিং কার্ট',
    emptyCartMsg: 'আপনার কার্ট এখন খালি। পছন্দের পণ্য কার্টে যোগ করুন।',
    removeItem: 'সরান',
    subtotalLabel: 'সাবটোটাল',
    deliveryLabel: 'ডেলিভারি চার্জ',
    totalLabel: 'সর্বমোট',
    nameLabel: 'আপনার নাম',
    namePlaceholder: 'সম্পূর্ণ নাম লিখুন',
    phoneLabel: 'মোবাইল নম্বর',
    phonePlaceholder: '01XXXXXXXXX',
    addrLabel: 'ডেলিভারি ঠিকানা',
    addrPlaceholder: 'বাসা, রোড, এলাকা ও শহর',
    payLabel: 'পেমেন্ট মাধ্যম',
    payCod: 'ক্যাশ অন ডেলিভারি',
    payBkash: 'বিকাশ',
    payNagad: 'নগদ',
    confirmOrderBtn: 'অর্ডার নিশ্চিত করুন',
    orderSuccessTitle: 'অর্ডার সফলভাবে গৃহীত হয়েছে!',
    orderSuccessPrefix: 'আপনার অর্ডার আইডি:',
    orderSuccessSuffix: 'আমাদের টিম শীঘ্রই আপনার সাথে যোগাযোগ করবে।',
    continueShopBtn: 'কেনাকাটা চালিয়ে যান',
  },
  en: {
    promoBar: '48-hour nationwide delivery • 12-month official warranty on every device',
    hotline: 'Hotline:',
    brandName: 'Projukti',
    brandSub: 'প্রযুক্তি',
    searchPlaceholder: 'Search devices (e.g., Sony, MacBook, Galaxy)...',
    cartBtn: 'Cart',
    addedToast: 'added to cart',
    heroBadge: 'New Collection 2026',
    heroTitle: 'Upgrade your everyday tech workflow',
    heroDesc: 'Verified authentic gadgets, official brand warranty, and 24-hour express home delivery inside Dhaka.',
    heroDescMobile: 'Authentic gadgets, official warranty & 24h Dhaka delivery.',
    heroCta: 'Browse Collection',
    heroSecondaryCta: 'Best Sellers',
    catalogTitle: 'Popular Electronics',
    catalogTitleMobile: 'Featured Gear',
    catalogSubtitle: 'Filter by price, stock, and category to find your next essential device',
    priceLabel: 'Price:',
    priceAll: 'All prices',
    priceUnder15: 'Under ৳15,000',
    price15to50: '৳15,000 - ৳50,000',
    priceAbove50: 'Above ৳50,000',
    inStockOnly: 'In stock only',
    sortLabel: 'Sort:',
    sortFeatured: 'Featured',
    sortAsc: 'Price: Low to High',
    sortAscMobile: 'Price: Low→High',
    sortDesc: 'Price: High to Low',
    sortDescMobile: 'Price: High→Low',
    inStock: 'In Stock',
    outOfStock: 'Out of Stock',
    inStockBadge: 'In Stock',
    outOfStockBadge: 'Out of Stock',
    detailsBtn: 'Details',
    addToCart: 'Add to Cart',
    addToCartShort: 'Add',
    buyNow: 'Buy Now',
    buyNowShort: 'Buy Now',
    emptyTitle: 'No matching products',
    emptyDesc: 'Try clearing filters or searching with a different keyword.',
    resetBtn: 'Reset Filters',
    trust1Title: '100% Authentic',
    trust1Desc: 'Serial-verified hardware backed by official brand warranty.',
    trust2Title: 'Fast Delivery',
    trust2Desc: '24-hour delivery in Dhaka and 48-hour nationwide shipping.',
    trust3Title: 'Secure Payments',
    trust3Desc: 'Pay smoothly via Cash on Delivery, bKash, or Nagad.',
    footerBrand: 'Projukti | প্রযুক্তি',
    footerBrandMobile: 'Projukti',
    footerAddr: 'Banani, Dhaka 1213',
    footerCopy: '© 2026 Projukti Electronics. All rights reserved.',
    backToShop: 'Back to all products',
    breadHome: 'Home',
    reviewsWord: 'reviews',
    saveWord: 'Save',
    colorLabel: 'Select finish / variant',
    colorLabelShort: 'Variant',
    assure1: '24h Delivery',
    assure2: '12m Warranty',
    assure3: '7d Return',
    tabSpecs: 'Specifications',
    tabSpecsMobile: 'Specs',
    tabReviews: 'Customer Reviews',
    tabReviewsMobile: 'Reviews',
    tabWarranty: 'Warranty & Delivery',
    tabWarrantyMobile: 'Warranty',
    war1: 'Every device includes a 12-month official brand warranty and verified invoice.',
    war2: '24-hour delivery inside Dhaka and 48-hour insured courier shipping nationwide.',
    war3: '7-day easy replacement guarantee for any verified manufacturing defect.',
    relatedTitle: 'You might also like',
    cartTitle: 'Your Shopping Cart',
    emptyCartMsg: 'Your cart is empty. Add your favorite tech to get started.',
    removeItem: 'Remove',
    subtotalLabel: 'Subtotal',
    deliveryLabel: 'Delivery Fee',
    totalLabel: 'Total',
    nameLabel: 'Full Name',
    namePlaceholder: 'Enter your full name',
    phoneLabel: 'Mobile Number',
    phonePlaceholder: '01XXXXXXXXX',
    addrLabel: 'Delivery Address',
    addrPlaceholder: 'House, road, area & city',
    payLabel: 'Payment Method',
    payCod: 'Cash on Delivery',
    payBkash: 'bKash',
    payNagad: 'Nagad',
    confirmOrderBtn: 'Confirm Order',
    orderSuccessTitle: 'Order placed successfully!',
    orderSuccessPrefix: 'Your Order ID:',
    orderSuccessSuffix: 'Our team will contact you shortly to confirm delivery.',
    continueShopBtn: 'Continue Shopping',
  },
} as const;

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

export function formatNum(value: number | string, lang: Lang): string {
  return lang === 'bn' ? toBnDigits(value) : String(value);
}

export function formatPrice(amount: number, lang: Lang): string {
  const formatted = Math.round(amount).toLocaleString('en-US');
  return lang === 'bn' ? `৳${toBnDigits(formatted)}` : `৳${formatted}`;
}

export function getDiscountPercent(price: number, oldPrice: number): number {
  if (!oldPrice || oldPrice <= price) return 0;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}
