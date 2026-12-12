export const TOTAL_FRAMES = 30;

export const SCROLL_CHAPTERS = [
  {
    id: "harvest",
    num: "01",
    range: [0, 0.34],
    eyebrow: "ORIGIN • COASTAL GROVES",
    title: "SUN-KISSED AT PEAK BRIX",
    description:
      "Hand-harvested golden pineapples picked at 18.4° Brix natural sweetness—never early, never ripened in transit.",
    metricValue: "18.4°",
    metricLabel: "BRIX SWEETNESS",
    badge: "SINGLE ORIGIN",
    stageBg:
      "radial-gradient(circle at 50% 48%, #c7b471 0%, #9b894d 58%, #463721 100%)",
  },
  {
    id: "burst",
    num: "02",
    range: [0.34, 0.68],
    eyebrow: "EXTRACTION • COLD HPP",
    title: "EXPLOSIVE RAW NECTAR",
    description:
      "Crushed within six hours using 600 MPa cold high-pressure instead of heat pasteurization, keeping living bromelain & bright aroma intact.",
    metricValue: "600",
    metricLabel: "MPA COLD PRESS",
    badge: "ZERO HEAT",
    stageBg:
      "radial-gradient(circle at 50% 48%, #d6b65b 0%, #9d7f36 56%, #3d2e1a 100%)",
  },
  {
    id: "bottled",
    num: "03",
    range: [0.68, 1.0],
    eyebrow: "POUR • GLASS & TIN",
    title: "BOTTLED PURE GOLD",
    description:
      "Sealed in chilled recyclable flint glass & sleek nitrogen-flushed tins with zero added sugar and zero concentrates.",
    metricValue: "0.0G",
    metricLabel: "ADDED SUGAR",
    badge: "100% PURE JUICE",
    stageBg:
      "radial-gradient(circle at 50% 48%, #bda766 0%, #7d6b39 54%, #2b2113 100%)",
  },
];

export const CATALOG_PRODUCTS = [
  {
    id: "pineapple-classic",
    slug: "pineapple",
    category: "pineapple",
    name: "GOLDEN PINEAPPLE",
    subtitle: "Single-Origin Cold-Pressed Nectar",
    badge: "FLAGSHIP",
    accent: "#F4C430",
    pillBg: "#FFF4CC",
    bottleImage: "/images/pineapple-bottle.jpg",
    tinImage: "/images/pineapple-tin.jpg",
    priceBottle: 24,
    priceTin: 22,
    description:
      "Nothing added, nothing boiled. Pressed from whole sun-cured coastal pineapples for an electric, velvety tropical pour.",
    notes: ["Honeyed Core", "Active Bromelain", "Bright Citrus Snap"],
    nutrition: {
      calories: "110",
      potassium: "240 mg",
      vitaminC: "130% DV",
      enzymes: "Active+",
    },
  },
  {
    id: "blood-orange",
    slug: "orange",
    category: "orange",
    name: "SUN BLOOD ORANGE",
    subtitle: "Valencia & Sicilian Citrus Press",
    badge: "NEW FLAVOR",
    accent: "#EA6D24",
    pillBg: "#FDE6D8",
    bottleImage: "/images/orange-bottle.jpg",
    tinImage: "/images/pineapple-tin.jpg",
    priceBottle: 25,
    priceTin: 23,
    description:
      "Cold-pressed grove oranges with a kiss of ruby blood orange rind—crisp morning sunshine without concentrate bitterness.",
    notes: ["Zesty Citrus Oil", "160% Vitamin C", "Velvet Pulp"],
    nutrition: {
      calories: "98",
      potassium: "270 mg",
      vitaminC: "160% DV",
      enzymes: "Cold Raw",
    },
  },
  {
    id: "beetrlime",
    slug: "beetrlime",
    category: "beetrlime",
    name: "BEETRLIME",
    subtitle: "Ruby Beetroot + Key Lime + Sea Salt",
    badge: "FEATURED",
    accent: "#9E1B44",
    pillBg: "#F7DCE5",
    bottleImage: "/images/beetrlime-bottle.jpg",
    tinImage: "/images/pineapple-tin.jpg",
    priceBottle: 26,
    priceTin: 24,
    description:
      "Earthy cold-pressed ruby beetroot balanced with sharp tropical key lime and trace coastal minerals for natural stamina.",
    notes: ["Ruby Beet Nitrates", "Electric Key Lime", "Clean Mineral Lift"],
    nutrition: {
      calories: "85",
      potassium: "310 mg",
      vitaminC: "110% DV",
      enzymes: "Electrolyte+",
    },
  },
  {
    id: "trio-box",
    slug: "variety",
    category: "variety",
    name: "THE TROPIC TRIO",
    subtitle: "2× Pineapple • 2× Orange • 2× BeetrLime",
    badge: "BESTSELLER",
    accent: "#463721",
    pillBg: "#EFEFD9",
    bottleImage: "/images/pineapple-bottle.jpg",
    tinImage: "/images/pineapple-tin.jpg",
    priceBottle: 25,
    priceTin: 23,
    description:
      "Experience every cold-pressed harvest in one chilled tasting box—ideal for gifting or upgrading your daily fridge ritual.",
    notes: ["All 3 Pressings", "Zero Added Sugar", "Chilled 24hr Dispatch"],
    nutrition: {
      calories: "85–110",
      potassium: "273 mg",
      vitaminC: "135% Avg",
      enzymes: "Full Spectrum",
    },
  },
];

export const STORY_PILLARS = [
  {
    code: "01 / HARVEST",
    stat: "06 HRS",
    title: "FIELD TO PRESS",
    body: "Every pineapple, orange, and ruby beet travels under 40km from grove to cold-press room so volatile aromatics stay alive.",
  },
  {
    code: "02 / PROCESS",
    stat: "600 MPA",
    title: "NEVER BOILED",
    body: "Thermal pasteurization dulls fresh fruit. High-pressure cold extraction preserves fresh-cut vibrancy for weeks.",
  },
  {
    code: "03 / VESSELS",
    stat: "2 WAYS",
    title: "GLASS OR CHILLED TIN",
    body: "Choose classic heirloom flint glass for slow pours at home, or our new featherweight matte aluminum tins for everywhere else.",
  },
];

export const TESTIMONIALS = [
  {
    quote:
      "The BeetrLime bottle after a morning run is unreal—earthy sweetness without that muddy aftertaste, just sharp lime.",
    author: "ANANYA R.",
    role: "Culinary Director, Bengaluru",
    rating: "5.0",
  },
  {
    quote:
      "The new Pineapple tins chill in ten minutes flat, and the Orange tastes like it was squeezed on a Sicilian terrace.",
    author: "KABIR M.",
    role: "Endurance Runner, Mumbai",
    rating: "5.0",
  },
  {
    quote:
      "Everything from the glass finish to the raw pineapple enzyme brightness feels miles ahead of supermarket juice.",
    author: "MEERA V.",
    role: "Studio Founder, Chennai",
    rating: "4.9",
  },
];
