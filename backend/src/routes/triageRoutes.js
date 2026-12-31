import express from "express";
import { z } from "zod";
import { query } from "../db/pool.js";
import { validate } from "../middleware/validate.js";

const router = express.Router();

const triageSchema = z.object({
  description: z
    .string()
    .trim()
    .min(4, "Describe your home or auto issue in at least 4 characters.")
    .max(600, "Description must be under 600 characters."),
  has_photo: z.boolean().optional().default(false),
});

const TRIAGE_RULES = [
  {
    key: "hvac",
    categoryName: "HVAC Services",
    urgency: "priority",
    minRm: 95,
    maxRm: 240,
    keywords: [
      "aircond",
      "aircon",
      "air cond",
      "ac ",
      "hvac",
      "not cold",
      "warm air",
      "chemical wash",
      "gas top",
      "compressor",
      "sejuk",
      "penghawa dingin",
      "冷气",
      "空调",
      "不冷",
      "洗冷气",
      "雪种",
    ],
  },
  {
    key: "plumbing",
    categoryName: "Plumbing",
    urgency: "urgent",
    minRm: 85,
    maxRm: 280,
    keywords: [
      "pipe",
      "plumb",
      "leak",
      "sink",
      "clog",
      "choke",
      "toilet",
      "tap",
      "faucet",
      "water heater",
      "drain",
      "paip",
      "bocor",
      "sinki",
      "tersumbat",
      "tandas",
      "水喉",
      "水管",
      "漏水",
      "堵塞",
      "马桶",
      "热水器",
    ],
  },
  {
    key: "electrical",
    categoryName: "Electrical",
    urgency: "urgent",
    minRm: 90,
    maxRm: 320,
    keywords: [
      "electric",
      "wiring",
      "db box",
      "trip",
      "short circuit",
      "socket",
      "plug",
      "power",
      "fan",
      "light",
      "spark",
      "elektrik",
      "pendawaian",
      "kipas",
      "lampu",
      "litar pintas",
      "电工",
      "跳闸",
      "短路",
      "插座",
      "电箱",
      "吊扇",
      "灯",
    ],
  },
  {
    key: "locksmith",
    categoryName: "Locksmith",
    urgency: "urgent",
    minRm: 70,
    maxRm: 220,
    keywords: [
      "lock",
      "key",
      "locked out",
      "smart lock",
      "door knob",
      "kunci",
      "terkunci",
      "开锁",
      "换锁",
      "钥匙",
      "门锁",
      "智能锁",
    ],
  },
  {
    key: "cleaning",
    categoryName: "House Cleaning",
    urgency: "standard",
    minRm: 110,
    maxRm: 360,
    keywords: [
      "clean",
      "maid",
      "dust",
      "move in",
      "move out",
      "spring clean",
      "sofa",
      "carpet",
      "bersih",
      "cuci rumah",
      "kemas",
      "保洁",
      "打扫",
      "清洁",
      "家政",
      "大扫除",
    ],
  },
  {
    key: "car_detailing",
    categoryName: "Car Detailing",
    urgency: "standard",
    minRm: 120,
    maxRm: 480,
    keywords: [
      "detailing",
      "polish",
      "ceramic",
      "wax",
      "car wash",
      "interior car",
      "cuci kereta",
      "kilat kereta",
      "洗车",
      "抛光",
      "打蜡",
      "镀晶",
      "汽车美容",
    ],
  },
  {
    key: "mechanic",
    categoryName: "Mechanic",
    urgency: "priority",
    minRm: 140,
    maxRm: 450,
    keywords: [
      "car",
      "engine",
      "battery",
      "brake",
      "oil change",
      "breakdown",
      "won't start",
      "tyre",
      "kereta",
      "enjin",
      "bateri",
      "brek",
      "mekanik",
      "修车",
      "电瓶",
      "刹车",
      "换黑油",
      "抛锚",
      "引擎",
    ],
  },
  {
    key: "pest",
    categoryName: "Pest Control",
    urgency: "priority",
    minRm: 150,
    maxRm: 420,
    keywords: [
      "pest",
      "termite",
      "cockroach",
      "ant",
      "rat",
      "rodent",
      "mosquito",
      "anai",
      "lipas",
      "semut",
      "tikus",
      "白蚁",
      "蟑螂",
      "蚂蚁",
      "老鼠",
      "除虫",
    ],
  },
  {
    key: "painting",
    categoryName: "Painter",
    urgency: "standard",
    minRm: 350,
    maxRm: 1400,
    keywords: [
      "paint",
      "wall",
      "peeling",
      "repaint",
      "cat dinding",
      "mengecat",
      "油漆",
      "刷墙",
      "掉漆",
      "粉刷",
    ],
  },
  {
    key: "roofing",
    categoryName: "Roofing & Gutter Services",
    urgency: "priority",
    minRm: 180,
    maxRm: 650,
    keywords: [
      "roof",
      "ceiling leak",
      "gutter",
      "waterproof",
      "bumbung",
      "siling bocor",
      "屋顶",
      "天花板漏水",
      "防水",
    ],
  },
  {
    key: "moving",
    categoryName: "Moving Services",
    urgency: "standard",
    minRm: 250,
    maxRm: 850,
    keywords: [
      "move",
      "lorry",
      "relocate",
      "furniture transport",
      "pindah",
      "lori",
      "搬家",
      "罗里",
      "货运",
    ],
  },
  {
    key: "handyman",
    categoryName: "Handyman",
    urgency: "standard",
    minRm: 80,
    maxRm: 220,
    keywords: [
      "drill",
      "mount",
      "shelf",
      "hinge",
      "curtain",
      "furniture",
      "assemble",
      "tv bracket",
      "tukang",
      "pasang",
      "gerudi",
      "安装",
      "钻孔",
      "家具",
      "挂画",
      "杂项",
    ],
  },
];

const classifyIssue = (rawText) => {
  const text = ` ${rawText.toLowerCase()} `;
  let best = null;
  let bestScore = 0;

  for (const rule of TRIAGE_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (text.includes(kw)) {
        score += kw.length >= 5 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }

  return best || TRIAGE_RULES[TRIAGE_RULES.length - 1];
};

router.post("/analyze", validate(triageSchema), async (req, res, next) => {
  try {
    const { description, has_photo } = req.body;
    const rule = classifyIssue(description);

    const catRes = await query(
      `SELECT categoryid, categoryname, description, icon_name
       FROM categories
       WHERE LOWER(categoryname) = LOWER($1)
       LIMIT 1`,
      [rule.categoryName],
    );

    const category = catRes.rows[0] || null;
    let providers = [];

    if (category) {
      const provRes = await query(
        `SELECT
           pp.profile_id,
           u.name,
           pp.location,
           pp.profile_image,
           COALESCE(pp.avg_rating, 0)::float AS avg_rating,
           COALESCE(pp.review_count, 0)::int AS review_count,
           COALESCE(pp.response_time_mins, 30)::int AS response_time_mins,
           COALESCE(pp.is_available, TRUE) AS is_available,
           pp.service_rates
         FROM provider_profiles pp
         JOIN users u ON u.id = pp.user_id
         WHERE u.verification_status = 'approved'
           AND COALESCE(pp.is_available, TRUE) = TRUE
           AND $1 = ANY(pp.category_ids)
         ORDER BY pp.avg_rating DESC, pp.review_count DESC
         LIMIT 3`,
        [category.categoryid],
      );

      providers = provRes.rows.map((p) => {
        const rates = Array.isArray(p.service_rates) ? p.service_rates : [];
        const prices = rates
          .map((r) => Number(r?.price))
          .filter((n) => Number.isFinite(n) && n >= 0);
        return {
          profile_id: p.profile_id,
          name: p.name,
          location: p.location,
          profile_image: p.profile_image,
          avg_rating: Number(p.avg_rating || 0),
          review_count: Number(p.review_count || 0),
          response_time_mins: Number(p.response_time_mins || 30),
          starting_price: prices.length > 0 ? Math.min(...prices) : null,
        };
      });
    }

    res.json({
      diagnosis_key: rule.key,
      urgency: rule.urgency,
      estimated_min_rm: rule.minRm,
      estimated_max_rm: rule.maxRm,
      photo_reviewed: Boolean(has_photo),
      category,
      matched_providers: providers,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
