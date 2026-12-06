import { AppData, Combo, Dish, Kind, PlateItem, SnackTag, Subcategory, TemplateSlot } from './types';

// Starter data. Everything here can be edited, hidden or deleted in the app.
// A trailing * marks a dish as Healthy.

const SUBS: Subcategory[] = [
  { id: 'bf_main', name: 'Main / Tiffin' },
  { id: 'bf_side', name: 'Side' },
  { id: 'bf_drink', name: 'Drink' },
  { id: 'bread', name: 'Bread' },
  { id: 'rice', name: 'Rice' },
  { id: 'dal', name: 'Dal / Kuzhambu' },
  { id: 'curry', name: 'Curry / Gravy' },
  { id: 'sabzi', name: 'Sabzi / Poriyal' },
  { id: 'rasam', name: 'Rasam' },
  { id: 'extras', name: 'Extras' },
  { id: 'sweet', name: 'Sweet' },
  { id: 'snack', name: 'Snacks' },
  { id: 'gen_b', name: 'General' },
  { id: 'gen_l', name: 'General' },
  { id: 'gen_d', name: 'General' },
];

/** Each main meal has its own "General" section for dishes saved without a section. */
export const GENERAL: Record<Exclude<Kind, 'snacks'>, string> = { breakfast: 'gen_b', lunch: 'gen_l', dinner: 'gen_d' };

/** Brings data saved by an older version of the app up to date. */
export function migrate(d: AppData) {
  for (const s of SUBS) if (!d.subs.some((x) => x.id === s.id)) d.subs.push({ ...s });
  for (const [k, id] of Object.entries(GENERAL) as [Exclude<Kind, 'snacks'>, string][]) {
    if (!d.templates[k].some((t) => t.subId === id)) d.templates[k].push({ subId: id, enabled: false });
  }
  d.recipes = d.recipes ?? [];
  d.groceries = d.groceries ?? [];
  // every recipe belongs to a dish
  for (const r of d.recipes) {
    if (r.dishId && d.dishes.some((x) => x.id === r.dishId)) continue;
    const ex = d.dishes.find((x) => x.name.toLowerCase() === r.name.toLowerCase());
    if (ex) r.dishId = ex.id;
    else {
      const id = 'd_' + slug(r.name || 'untitled') + '-' + Math.random().toString(36).slice(2, 6);
      d.dishes.push({ id, name: r.name || 'Untitled recipe', subIds: ['gen_l', 'gen_d'], cuisineIds: r.cuisineId ? [r.cuisineId] : [] });
      r.dishId = id;
    }
  }
  return d;
}

const lunchSlots = (): TemplateSlot[] => [
  { subId: 'bread', enabled: true },
  { subId: 'rice', enabled: true },
  { subId: 'dal', enabled: true },
  { subId: 'curry', enabled: true },
  { subId: 'sabzi', enabled: true },
  { subId: 'rasam', enabled: false },
  { subId: 'extras', enabled: true },
  { subId: 'sweet', enabled: false },
];

const TEMPLATES: Record<Kind, TemplateSlot[]> = {
  breakfast: [
    { subId: 'bf_main', enabled: true, label: 'Main' },
    { subId: 'bf_side', enabled: true },
    { subId: 'bf_drink', enabled: true },
  ],
  lunch: lunchSlots(),
  dinner: [...lunchSlots(), { subId: 'bf_main', enabled: false, label: 'Tiffin' }],
  snacks: [{ subId: 'snack', enabled: true }],
};

type G = [sub: string, cuisine: '' | 'T' | 'N', names: string, tags?: SnackTag[], healthy?: boolean];

const GROUPS: G[] = [
  ['bf_main', 'T', 'Idli · Rava idli · Plain dosa · Masala dosa · Onion uthappam · Rava dosa · Ragi dosa* · Wheat dosa* · Oats dosa* · Adai* · Ven pongal · Rava upma · Semiya upma · Rava kichadi · Idiyappam · Appam · Kuzhi paniyaram'],
  ['bf_main', 'N', 'Aloo paratha · Gobi paratha · Paneer paratha · Methi paratha · Poha · Besan chilla* · Moong dal chilla* · Puri · Daliya (broken-wheat porridge)* · Oats porridge* · Sabudana khichdi · Vegetable sandwich · Paneer bhurji'],
  ['bf_side', 'T', 'Sambar · Tiffin sambar · Coconut chutney · Tomato chutney · Coriander chutney · Kara chutney · Peanut chutney · Mint chutney · Idli podi with oil/ghee · Potato masala (for dosa) · Vada curry · Veg kurma · Veg stew · Jaggery'],
  ['bf_side', 'N', 'Curd / dahi · Aloo sabzi (for puri) · Green chutney · Mango / lime pickle · White butter · Boondi raita'],
  ['bf_drink', 'T', 'Filter coffee · Ragi malt* · Sukku malli coffee*'],
  ['bf_drink', 'N', 'Masala chai · Ginger tea · Badam milk · Haldi milk*'],
  ['bf_drink', '', 'Green tea* · Plain milk · Fresh orange juice*'],

  ['bread', 'T', 'Parotta · Chapati (Tamil-style, soft)'],
  ['bread', 'N', 'Phulka* · Chapati · Plain paratha · Lachha paratha · Puri · Bhatura · Tandoori roti · Naan · Methi paratha · Bajra roti* · Jowar roti* · Makki ki roti'],
  ['rice', 'T', 'Steamed rice · Curd rice · Lemon rice · Puliyodarai (tamarind rice) · Tomato rice · Coconut rice · Sambar sadam · Mint rice · Ghee rice · Veg biryani (Tamil style) · Thayir sadam with pomegranate'],
  ['rice', 'N', 'Steamed basmati · Jeera rice · Veg pulao · Peas pulao · Veg biryani · Moong dal khichdi* · Brown rice*'],
  ['dal', 'T', 'Drumstick sambar · Small-onion (vengaya) sambar · Mixed-veg sambar · Vatha kuzhambu · Mor kuzhambu · Kara kuzhambu · Puli kuzhambu · Poricha kuzhambu · Ennai kathirikai kuzhambu · Paruppu (dal with ghee)* · Keerai masiyal*'],
  ['dal', 'N', 'Dal tadka · Dal fry · Dal makhani · Moong dal* · Masoor dal* · Chana dal · Panchmel dal · Kadhi pakora · Plain kadhi'],
  ['curry', 'T', 'Veg kurma · Kadala curry · Chettinad veg curry · Mushroom chettinad · Paneer chettinad · Veg stew'],
  ['curry', 'N', 'Paneer butter masala · Palak paneer* · Kadai paneer · Matar paneer · Shahi paneer · Chole · Rajma* · Malai kofta · Dum aloo · Mix veg curry · Navratan korma · Methi malai matar · Mushroom masala · Aloo matar'],
  ['sabzi', 'T', 'Beans poriyal* · Cabbage poriyal* · Carrot poriyal* · Beetroot poriyal* · Kothavarangai (cluster beans) poriyal* · Keerai poriyal* · Avial* · Potato roast · Vazhakkai (raw banana) fry · Vendakkai (okra) fry · Senai (yam) roast · Moong dal kootu* · Pumpkin kootu* · Chow chow kootu* · Snake gourd kootu*'],
  ['sabzi', 'N', 'Aloo gobi · Bhindi fry · Jeera aloo · Aloo methi · Baingan bharta* · Cabbage matar* · Lauki sabzi* · Gajar matar* · Palak aloo · Karela fry* · Mix veg dry* · Sarson ka saag* · Tinda masala'],
  ['rasam', 'T', 'Tomato rasam · Pepper (milagu) rasam* · Lemon rasam* · Paruppu rasam · Mysore rasam · Garlic (poondu) rasam* · Jeera rasam* · Pineapple rasam'],
  ['extras', 'T', 'Appalam · Vadam · Kosambari (moong-cucumber salad)* · Mango pickle · Lemon pickle · Plain curd'],
  ['extras', 'N', 'Boondi raita · Cucumber raita* · Onion raita · Green salad* · Kachumber salad* · Sprouts salad* · Papad · Masala papad · Mixed pickle'],
  ['sweet', 'T', 'Semiya payasam · Paal payasam · Paruppu payasam · Rava kesari · Sakkarai pongal'],
  ['sweet', 'N', 'Rice kheer · Gulab jamun · Gajar halwa · Moong dal halwa · Rasgulla · Shrikhand'],

  // Snacks: one shared list for Snack 1, 2 and 3
  ['snack', '', 'Banana · Apple · Papaya · Guava · Pomegranate · Orange · Watermelon · Mixed fruit bowl · Dates', ['Fruit'], true],
  ['snack', 'T', 'Chana sundal · Pattani (green peas) sundal · Kondakadalai (black chana) sundal · Steamed kozhukattai · Ragi kozhukattai · Sweet potato (boiled) · Ragi laddu', [], true],
  ['snack', 'N', 'Sprouts salad · Roasted makhana · Roasted chana', [], true],
  ['snack', '', 'Soaked almonds · Mixed nuts · Greek yogurt with fruit · Cucumber & carrot sticks', [], true],
  ['snack', 'T', 'Medu vada · Masala (paruppu) vadai · Onion bajji · Vazhakkai bajji · Bonda · Murukku · Thattai · Ribbon pakoda · Kara pori · Kozhukattai (sweet)'],
  ['snack', 'N', 'Samosa · Onion pakora · Paneer pakora · Aloo tikki · Kachori · Paneer tikka · Masala peanuts · Namak para'],
  ['snack', '', 'Fruit chaat · Chana chaat · Sprouts chaat · Moong dal chaat · Cucumber-tomato chaat', ['Chaat'], true],
  ['snack', 'N', 'Sweet corn chaat · Peanut chaat', ['Chaat'], true],
  ['snack', 'N', 'Bhel puri · Sev puri · Pani puri · Dahi puri · Papdi chaat · Aloo chaat · Samosa chaat · Aloo tikki chaat · Ragda pattice · Dahi bhalla · Raj kachori · Kachori chaat', ['Chaat']],
  ['snack', 'T', 'Masala puri (Chennai style) · Kara pori bhel · Sundal chaat', ['Chaat']],
  ['snack', '', 'Coconut water · Nimbu pani (lemon water) · Green tea · Fresh fruit juice (no sugar) · Sugarcane juice', ['Drink'], true],
  ['snack', 'T', 'Buttermilk / Neer mor · Ragi malt · Sukku malli coffee', ['Drink'], true],
  ['snack', 'N', 'Masala chaas', ['Drink'], true],
  ['snack', 'T', 'Filter coffee · Nannari sarbath · Panakam · Jigarthanda', ['Drink']],
  ['snack', 'N', 'Masala chai · Ginger tea · Sweet lassi · Salted lassi · Badam milk', ['Drink']],
  ['snack', '', 'Fresh lime soda', ['Drink']],
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

type ComboSeed = [name: string, showFor: Kind[], items: string, healthy?: boolean];
// items: "sub:Dish name, sub:Dish name"
const COMBOS: ComboSeed[] = [
  ['Idli set', ['breakfast'], 'bf_main:Idli, bf_side:Sambar, bf_side:Coconut chutney'],
  ['Dosa set', ['breakfast'], 'bf_main:Masala dosa, bf_side:Sambar, bf_side:Coconut chutney'],
  ['Pongal set', ['breakfast'], 'bf_main:Ven pongal, bf_side:Sambar, bf_side:Coconut chutney'],
  ['Idiyappam & kurma', ['breakfast'], 'bf_main:Idiyappam, bf_side:Veg kurma'],
  ['Adai avial', ['breakfast'], 'bf_main:Adai, bf_side:Avial, bf_side:Jaggery'],
  ['Poha & chai', ['breakfast'], 'bf_main:Poha, bf_drink:Masala chai'],
  ['Paratha plate', ['breakfast'], 'bf_main:Aloo paratha, bf_side:Curd / dahi, bf_side:Mango / lime pickle'],
  ['Puri bhaji', ['breakfast'], 'bf_main:Puri, bf_side:Aloo sabzi (for puri)'],
  ['Chilla plate', ['breakfast'], 'bf_main:Moong dal chilla, bf_side:Green chutney', true],

  ['Full Tamil meals', ['lunch', 'dinner'], 'rice:Steamed rice, dal:Mixed-veg sambar, rasam:Tomato rasam, sabzi:Beans poriyal, sabzi:Pumpkin kootu, extras:Appalam, extras:Plain curd'],
  ['Sambar sadam set', ['lunch', 'dinner'], 'rice:Sambar sadam, sabzi:Potato roast, extras:Appalam'],
  ['Curd rice set', ['lunch', 'dinner'], 'rice:Curd rice, extras:Mango pickle, sabzi:Vazhakkai (raw banana) fry'],
  ['Puliyodarai set', ['lunch', 'dinner'], 'rice:Puliyodarai (tamarind rice), extras:Appalam, extras:Plain curd'],
  ['Dal roti sabzi', ['lunch', 'dinner'], 'bread:Phulka, dal:Dal tadka, sabzi:Aloo gobi, extras:Green salad', true],
  ['Rajma chawal', ['lunch', 'dinner'], 'curry:Rajma, rice:Steamed basmati, extras:Kachumber salad'],
  ['Chole bhature', ['lunch', 'dinner'], 'curry:Chole, bread:Bhatura, extras:Onion raita'],
  ['Kadhi chawal', ['lunch', 'dinner'], 'dal:Kadhi pakora, rice:Steamed basmati, extras:Papad'],
  ['Pulao & raita', ['lunch', 'dinner'], 'rice:Veg pulao, extras:Boondi raita, extras:Papad'],

  ['Chapati night', ['dinner'], 'bread:Chapati, curry:Paneer butter masala, rice:Jeera rice'],
  ['Light dal dinner', ['dinner'], 'bread:Phulka, dal:Moong dal, sabzi:Bhindi fry', true],
  ['Khichdi kadhi', ['dinner'], 'rice:Moong dal khichdi, dal:Plain kadhi, extras:Papad'],
  ['Dosa night', ['dinner'], 'bf_main:Plain dosa, dal:Sambar, extras:Tomato chutney'],
  ['Parotta kurma', ['dinner'], 'bread:Parotta, curry:Veg kurma'],
  ['Appam stew', ['dinner'], 'bf_main:Appam, curry:Veg stew'],
  ['Chapati kurma', ['dinner'], 'bread:Chapati, curry:Veg kurma, extras:Cucumber raita'],

  ['Sundal & coffee', ['snacks'], 'snack:Chana sundal, snack:Filter coffee'],
  ['Chai & makhana', ['snacks'], 'snack:Masala chai, snack:Roasted makhana', true],
  ['Fruit & coconut water', ['snacks'], 'snack:Mixed fruit bowl, snack:Coconut water', true],
  ['Bajji & tea', ['snacks'], 'snack:Onion bajji, snack:Ginger tea'],
  ['Samosa chai', ['snacks'], 'snack:Samosa, snack:Masala chai'],
  ['Chaat time', ['snacks'], 'snack:Pani puri, snack:Fresh lime soda'],
  ['Healthy chaat', ['snacks'], 'snack:Sprouts chaat, snack:Coconut water', true],
  ['Sprouts & buttermilk', ['snacks'], 'snack:Sprouts salad, snack:Buttermilk / Neer mor', true],
];

export function buildSeed(): AppData {
  const cuisines = [
    { id: 'tamil', name: 'Tamil', color: '#FFB86B' },
    { id: 'north', name: 'North Indian', color: '#7CC7FF' },
  ];
  const byName = new Map<string, Dish>();
  const dishes: Dish[] = [];
  const upsert = (name: string, sub: string, cuisine: string | null, tags: SnackTag[] = [], healthy = false): Dish => {
    const key = name.toLowerCase();
    let d = byName.get(key);
    if (!d) {
      d = { id: 'd_' + slug(name), name, subIds: [], cuisineIds: [] };
      byName.set(key, d);
      dishes.push(d);
    }
    if (!d.subIds.includes(sub)) d.subIds.push(sub);
    if (cuisine && !d.cuisineIds.includes(cuisine)) d.cuisineIds.push(cuisine);
    if (healthy) d.healthy = true;
    for (const t of tags) {
      d.tags = d.tags ?? [];
      if (!d.tags.includes(t)) d.tags.push(t);
    }
    return d;
  };
  for (const [sub, cc, names, tags, healthyAll] of GROUPS) {
    const cuisine = cc === 'T' ? 'tamil' : cc === 'N' ? 'north' : null;
    for (const raw of names.split(' · ')) {
      const healthy = raw.endsWith('*') || !!healthyAll;
      upsert(raw.replace(/\*$/, '').trim(), sub, cuisine, tags ?? [], healthy);
    }
  }
  const combos: Combo[] = COMBOS.map(([name, showFor, items, healthy]) => {
    const list: PlateItem[] = items.split(', ').map((it) => {
      const i = it.indexOf(':');
      const sub = it.slice(0, i);
      const d = upsert(it.slice(i + 1), sub, null);
      return { subId: sub, dishId: d.id };
    });
    const data = { name, showFor, items: list, healthy: !!healthy };
    return { id: 'c_' + slug(name), preloaded: true, ...data, original: JSON.parse(JSON.stringify(data)) };
  });
  return migrate({
    version: 1,
    cuisines,
    subs: SUBS.map((s) => ({ ...s })),
    templates: JSON.parse(JSON.stringify(TEMPLATES)),
    dishes,
    plan: {},
    combos,
    recipes: [
      {
        id: 'r_paneer_butter_masala',
        name: 'Paneer butter masala',
        dishId: 'd_paneer-butter-masala',
        cuisineId: 'north',
        timeMins: 35,
        serves: 3,
        ingredients: [
          { name: 'Paneer', qty: '250 g' },
          { name: 'Tomatoes', qty: '3 medium' },
          { name: 'Butter', qty: '2 tbsp' },
          { name: 'Cashews', qty: '12' },
          { name: 'Fresh cream', qty: '3 tbsp' },
          { name: 'Kashmiri chilli powder', qty: '1 tsp' },
          { name: 'Kasuri methi', qty: '1 tsp' },
        ],
        steps: [
          'Soak the cashews in hot water for 15 minutes.',
          'Sauté chopped tomatoes with the cashews until soft, then blend smooth.',
          'Melt butter, add chilli powder and the tomato-cashew paste. Cook 5 minutes.',
          'Add a little water, salt and the paneer cubes. Simmer 3 minutes.',
          'Stir in the cream and crushed kasuri methi. Serve hot.',
        ],
        links: [{ url: 'https://www.youtube.com/results?search_query=paneer+butter+masala', title: 'Search YouTube for paneer butter masala' }],
        notes: 'This is a sample recipe. Edit it or delete it.',
      },
    ],
    groceries: [],
  });
}
