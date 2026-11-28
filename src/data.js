// All product names, descriptions and claims below come from kalleh.com
// (product-category/icecream and each product page). Copy is paraphrased only
// for length — no ingredient, nutrition or production claim is added.
import urls from './urls.json';

const img = (slug) => `/products/${slug}.webp`;

export const BRANDS = {
  fordo: {
    name: 'فوردو',
    tone: 'خاص و دسری',
    line: 'برای دوستداران تجربه‌های خاص‌تر؛ از ژلاتو و لیوانی‌های پریمیوم تا چوبی‌های مغزدار و طعم‌های الهام‌گرفته از دسرهای مشهور.',
    color: '#7a1f2b',
  },
  jeeto: {
    name: 'جیتو',
    tone: 'پرانرژی و مدرن',
    line: 'خنکی شاد و بازیگوش؛ یخی‌های میوه‌ای و رنگارنگ که هم بازیگوش‌اند و هم خنک‌کننده.',
    color: '#3f9b4b',
  },
  rendo: {
    name: 'رندو',
    tone: 'اصیل و خانوادگی',
    line: 'طعم‌هایی که حس آشنای یک بستنی خانوادگی را زنده می‌کنند؛ از پاکتی‌های یک لیتری تا چوبی‌های ویژه با طعم‌های ایرانی.',
    color: '#c8102e',
  },
  sorbon: { name: 'سوربن', tone: '', line: '', color: '#2a7fc1' },
};

export const FORMATS = [
  { id: 'all', label: 'همه' },
  { id: 'pakati', label: 'بستنی پاکتی', line: 'انتخاب خانواده‌ها؛ برای مهمانی‌ها، دورهمی‌ها و خانه‌های پرجمعیت.' },
  { id: 'choobi', label: 'بستنی چوبی', line: 'از سری اقتصادی تا پریمیوم؛ بخش جدانشدنی خاطرات تابستانی.' },
  { id: 'livani', label: 'بستنی لیوانی', line: 'دسر شخصی و جمع‌وجور، همراه خوبی برای استراحت‌های کوتاه.' },
  { id: 'yakhi', label: 'بستنی یخی', line: 'برای وقتی که بیشتر از بافت خامه‌ای، دنبال طراوت و خنکی هستید.' },
  { id: 'ghifi', label: 'بستنی قیفی', line: 'ترکیب بافت ترد نان قیفی و بستنی نرم؛ هیجان در هر گاز.' },
  { id: 'hasiri', label: 'بستنی حصیری', line: 'برای تجربه‌هایی متفاوت‌تر از بستنی کلاسیک.' },
  { id: 'dessert', label: 'دسر و کیک بستنی', line: 'انتخاب‌هایی شیک‌تر و مناسب مهمانی و پذیرایی.' },
];

// Hero products: the six that travel. `shape` drives the 3D packaging profile.
// `ing` lists the floating ingredient types — each maps to an ingredient
// named in the official description.
export const HERO = [
  {
    slug: 'mulberry-chocolate',
    name: 'بستنی دو لایه شاتوت شکلات فوردو',
    short: 'شاتوت شکلات',
    word: 'شاتوت',
    brand: 'fordo',
    format: 'choobi',
    shape: 'pillow',
    bg: '#7a2d63',
    deep: '#35102c',
    ink: '#fff1f7',
    accent: '#f05a8e',
    desc: 'ترکیبی از بستنی وانیلی، روکش میوه‌ای شاتوت و پوشش شکلاتی؛ طعم میوه‌ای و شکلات، کنار هم در یک بستنی چوبی.',
    parts: ['بستنی وانیلی', 'روکش میوه‌ای شاتوت', 'پوشش شکلاتی'],
    flavor: 'شاتوت، شکلات و وانیل',
    texture: 'دو لایه، دو حس',
    textureBody: 'کنار هم قرار گرفتن طعم میوه‌ای و شکلات در یک بستنی چوبی ۹۰ گرمی؛ برای علاقه‌مندان به دسرهای میوه‌ای و شکلاتی.',
    ing: ['mulberry', 'chocolate'],
  },
  {
    slug: 'nutter-almond',
    name: 'بستنی ناتر بادام شکلات فوردو',
    short: 'ناتر بادام شکلات',
    word: 'ناتر',
    brand: 'fordo',
    format: 'choobi',
    shape: 'pillow',
    bg: '#8c4a2f',
    deep: '#4a2215',
    ink: '#fff3e2',
    accent: '#f2b45a',
    desc: 'بستنی وانیلی با رگه‌های شکلاتی، روکش شکلات و تکه‌های درشت بادام برشته و غلات؛ انتخابی متفاوت برای دوستداران بستنی‌های مغزدار.',
    parts: ['بستنی وانیلی', 'رگه‌های شکلاتی', 'روکش شکلات', 'بادام برشته', 'غلات'],
    flavor: 'وانیل، شکلات و بادام برشته',
    texture: 'بافت کرمی، پوشش ترد',
    textureBody: 'ترکیب بافت کرمی بستنی با پوشش ترد شکلات، بادام و غلات؛ در قالب یک بستنی ۶۰ گرمی.',
    ing: ['almond', 'chocolate', 'cereal'],
  },
  {
    slug: 'dubai-chocolate',
    name: 'بستنی شکلات دبی فوردو',
    short: 'شکلات دبی',
    word: 'دبی',
    brand: 'fordo',
    format: 'choobi',
    shape: 'pillow',
    bg: '#7f9f4f',
    deep: '#3c4a1f',
    ink: '#fbf6e8',
    accent: '#e9c46a',
    desc: 'بستنی چوبی با پایه پسته‌ای، لایه کارامل نمکی و روکش شکلاتی همراه با رشته‌های ترد کادایف؛ الهام‌گرفته از دسر معروف شکلات دبی.',
    parts: ['پایه پسته‌ای', 'کارامل نمکی', 'روکش شکلاتی', 'رشته‌های ترد کادایف'],
    flavor: 'پسته، کارامل نمکی و شکلات',
    texture: 'نرمی پسته، تردی کادایف',
    textureBody: 'لایه‌ای از کارامل نمکی میان پایه پسته‌ای و روکش شکلاتی، با رشته‌های ترد کادایف.',
    ing: ['pistachio', 'chocolate', 'kadayif'],
  },
  {
    slug: 'creme-brulee',
    name: 'بستنی لیوانی کرم بروله فوردو',
    short: 'کرم بروله',
    word: 'بروله',
    brand: 'fordo',
    format: 'livani',
    shape: 'cup',
    bg: '#d48a3c',
    deep: '#6e2a1c',
    ink: '#fff6e8',
    accent: '#7a1f2b',
    desc: 'با الهام از دسر معروف فرانسوی کرم بروله؛ ترکیب پایه خامه‌ای نرم و تکه‌های واقعی کارامل در قالب یک بستنی لیوانی.',
    parts: ['پایه خامه‌ای نرم', 'تکه‌های واقعی کارامل'],
    flavor: 'خامه و کارامل',
    texture: 'خامه‌ای نرم، کارامل ترد',
    textureBody: 'پایه خامه‌ای نرم در کنار تکه‌های واقعی کارامل؛ طعم متمایز یک دسر کلاسیک، این بار منجمد.',
    ing: ['caramel', 'cream'],
  },
  {
    slug: 'pina-colada',
    name: 'بستنی یخی پیناکولادا جیتو',
    short: 'پیناکولادا',
    word: 'استوایی',
    brand: 'jeeto',
    format: 'yakhi',
    shape: 'pillow',
    bg: '#f2c23c',
    deep: '#7a5a00',
    ink: '#2a2140',
    accent: '#8c7bd6',
    desc: 'ترکیب آناناس و نارگیل طبیعی با بافت یخی شاداب‌کننده؛ سفری هیجان‌انگیز به حال‌وهوای استوایی.',
    parts: ['آناناس', 'نارگیل', 'بافت یخی'],
    flavor: 'آناناس و نارگیل',
    texture: 'یخی و شاداب',
    textureBody: 'بافت یخی شاداب‌کننده؛ گزینه‌ای خنک، سبک و متفاوت برای روزهای گرم سال.',
    ing: ['pineapple', 'coconut', 'ice'],
  },
  {
    slug: 'orange-sugarfree',
    name: 'بستنی یخی پرتقال بدون قند جیتو',
    short: 'پرتقال بدون قند',
    word: 'پرتقال',
    brand: 'jeeto',
    format: 'yakhi',
    shape: 'pillow',
    bg: '#f08a24',
    deep: '#7a3300',
    ink: '#fffaf0',
    accent: '#4fae4a',
    desc: 'با کنسانتره پرتقال و طعم‌دهنده طبیعی پرتقال؛ بدون افزودن ساکاروز، با شیرینی‌ای که از زایلیتول و سوکرالوز می‌آید.',
    parts: ['کنسانتره پرتقال', 'طعم‌دهنده طبیعی پرتقال', 'زایلیتول و سوکرالوز'],
    flavor: 'پرتقال، بدون افزودن ساکاروز',
    texture: 'یخی و خنک',
    textureBody: 'طعم پرتقال، وقتی با یک بافت یخی و خنک همراه می‌شود، تجربه‌ای متفاوت از یک بستنی میوه‌ای می‌سازد.',
    ing: ['orange', 'ice'],
  },
  {
    slug: 'blueberry-marshmallow',
    name: 'بستنی پاکتی بلوبری مارشمالو ۱ لیتری رندو',
    short: 'بلوبری مارشمالو',
    word: 'بلوبری',
    brand: 'rendo',
    format: 'pakati',
    shape: 'box',
    bg: '#5b7fd4',
    deep: '#1f2f6b',
    ink: '#f6f8ff',
    accent: '#ffd6e8',
    desc: 'ترکیبی از طعم میوه‌ای بلوبری و تکه‌های مارشمالو؛ یک لیتر برای جمع‌های خانوادگی، پذیرایی و دسرهایی مانند میلک‌شیک.',
    parts: ['طعم بلوبری', 'تکه‌های مارشمالو', '۱ لیتر'],
    flavor: 'بلوبری و مارشمالو',
    texture: 'نرم با تکه‌های مارشمالو',
    textureBody: 'طعم میوه‌ای بلوبری با تکه‌های مارشمالو؛ برای سرو در جمع یا ساختن دسرهایی مثل بستنی با براونی.',
    ing: ['blueberry', 'marshmallow'],
  },
].map((p) => ({ ...p, img: img(p.slug), url: urls[p.slug] }));

// The wider collection shown as cards. Hero products are included so the
// traveller has a card to land on.
const C = (slug, name, brand, format, desc = '') => ({ slug, name, brand, format, desc, img: img(slug), url: urls[slug] });
const heroCard = (p) => C(p.slug, p.name, p.brand, p.format, p.desc);
const H = Object.fromEntries(HERO.map((p) => [p.slug, p]));

export const COLLECTION = [
  heroCard(H['mulberry-chocolate']),
  heroCard(H['nutter-almond']),
  heroCard(H['blueberry-marshmallow']),
  heroCard(H['creme-brulee']),
  heroCard(H['pina-colada']),
  C('gelato-pistachio', 'بستنی ژلاتو پسته فوردو', 'fordo', 'livani', 'با ۱۸ گرم پسته و شیر پرچرب؛ طعمی مغزی و مشخص با بافت خامه‌ای و تکه‌های پسته.'),
  heroCard(H['dubai-chocolate']),
  C('mango-1l', 'بستنی پاکتی انبه ۱ لیتری رندو', 'rendo', 'pakati', 'طعم استوایی و شیرین انبه با بافتی از شیر تازه و چربی لبنی؛ برای شیک‌های کافه‌ای و پذیرایی در دورهمی‌ها.'),
  C('dooki-chocolate', 'بستنی دوکی قیفی شکلاتی رندو', 'rendo', 'ghifi', 'ترکیب بافت لطیف و خنک بستنی با طعم ترد ویفر.'),
  heroCard(H['orange-sugarfree']),
  C('tropical', 'بستنی استوایی فوردو', 'fordo', 'choobi', 'بستنی خامه‌ای وانیلی با روکش میوه‌ای انبه و هلو؛ طعمی شیرین و میوه‌ای در قالب یک بستنی چوبی.'),
  C('tahini-date', 'بستنی لیوانی ارده شیره خرما فوردو', 'fordo', 'livani', 'ترکیب آشنای ارده و شیره خرما، این بار در قالب یک بستنی؛ برای علاقه‌مندان به مزه‌های کنجدی و خرمایی.'),
  C('hasiri-saffron', 'بستنی حصیری زعفرانی رندو', 'rendo', 'hasiri', 'میان‌وعده‌ای اصیل و خاطره‌انگیز؛ طعمی سنتی با بافتی مدرن و متفاوت.'),
  C('gaz', 'بستنی چوبی گز ویژه رندو', 'rendo', 'choobi', 'با همان عطر و طعم نوستالژیک گز سنتی اصفهان، این بار خنک.'),
  C('lava-cake', 'کیک لاوا فوردو', 'fordo', 'dessert', 'دسری شکلاتی با مرکز روان و بافت نرم که پس از گرم شدن، شکلات داخلش با اولین برش نمایان می‌شود.'),
  C('lemon-sugarfree', 'بستنی یخی لیمو بدون قند جیتو', 'jeeto', 'yakhi', 'طعم لیمو و خنکی بافت یخی، با شیرینی حاصل از زایلیتول و سوکرالوز.'),
  C('pomegranate-sorbetto', 'بستنی لیوانی سوربتو انار فوردو', 'fordo', 'livani', 'برای کسانی که مزه میوه‌های ترش و شیرین را ترجیح می‌دهند؛ طعم انار با ماهیت متفاوت سوربتو.'),
  C('saffron-1l', 'بستنی پاکتی زعفرانی ۱ لیتری رندو', 'rendo', 'pakati', 'شیر تازه، بافت نرم کرمی و عطر زعفران ایرانی؛ به‌تنهایی یا در کنار شیرینی و فالوده.'),
  C('frutis-red', 'بستنی فروتیس میوه‌های قرمز فوردو', 'fordo', 'choobi', 'بافت کرمی بستنی وانیلی با روکشی یخی از میوه‌های قرمز؛ یک بستنی ۹۰ گرمی دوبخشی.'),
  C('sorbon-vanilla', 'بستنی قیفی ویفری وانیلی سوربن', 'sorbon', 'ghifi', 'انتخابی دلچسب برای لذت بردن از طعم بستنی.'),
  C('gelato-saffron', 'بستنی ژلاتو زعفران فوردو', 'fordo', 'livani', 'زعفران، گلاب و پسته؛ طعمی الهام‌گرفته از عطر دسرهای ایرانی با رنگ طلایی و بافت خامه‌ای.'),
  C('coffee-brownie', 'بستنی پاکتی قهوه با کیک براونی ۱ لیتری رندو', 'rendo', 'pakati', 'یک دسر مدرن و کافه‌ای برای تجربه طعمی متفاوت از بستنی‌های معمولی.'),
  C('lavender-tea', 'بستنی چوبی چای لوندر ویژه رندو', 'rendo', 'choobi', 'عطر و طعمی تازه برای طرفداران بستنی که دنبال سورپرایز هستند.'),
];

// Finale composition (non-travelling, decorative 3D products).
export const FINALE = ['gelato-pistachio', 'lava-cake', 'tropical', 'pomegranate-sorbetto', 'mango-1l', 'gelato-saffron', 'frutis-red', 'tahini-date'];
export const SHAPE_OF = {
  'gelato-pistachio': 'cup', 'gelato-saffron': 'cup', 'pomegranate-sorbetto': 'cup', 'tahini-date': 'cup', 'creme-brulee': 'cup',
  'lava-cake': 'box', 'mango-1l': 'box', 'saffron-1l': 'box', 'coffee-brownie': 'box', 'blueberry-marshmallow': 'box',
};

export const CATALOG_URL = 'https://kalleh.com/product-category/icecream/';

export const STAGES = [
  { id: 'quality', num: '۰۱', title: 'کیفیت مواد اولیه' },
  { id: 'blend', num: '۰۲', title: 'ترکیب طعم‌ها' },
  { id: 'texture', num: '۰۳', title: 'تجربه بافت و خنکی' },
  { id: 'identity', num: '۰۴', title: 'هویت هر محصول' },
];

export const FORMAT_LABEL = Object.fromEntries(FORMATS.map((f) => [f.id, f.label]));
