import bcrypt from "bcrypt";
import path from "path";
import { fileURLToPath } from "url";
import { pool, withTransaction } from "./pool.js";
import { runMigrations } from "./migrate.js";
import { ensureDemoAssets } from "./demoAssets.js";

const __filename = fileURLToPath(import.meta.url);

export const DEMO_PASSWORD = "DemoUser@2026!";

export const DEMO_ACCOUNTS = {
  user: "demo.client@mrtasky.my",
  provider: "demo.provider@mrtasky.my",
  admin: "demo.admin@mrtasky.my",
};

const DEFAULT_CATEGORIES = [
  {
    name: "Plumbing",
    description:
      "Leak detection, pipe repairs, water heater installation, and drain unclogging.",
    icon: "Droplets",
    featured: true,
    image: "/images/categories/plumbing.jpg",
  },
  {
    name: "Electrical",
    description:
      "Certified wiring, DB box upgrades, ceiling fan mounting, and fault troubleshooting.",
    icon: "Zap",
    featured: true,
    image: "/images/categories/electrical.jpg",
  },
  {
    name: "HVAC Services",
    description:
      "Aircond chemical overhaul, gas top-up, compressor diagnostics, and new unit installation.",
    icon: "Wind",
    featured: true,
    image: "/images/categories/hvac-services.png",
  },
  {
    name: "House Cleaning",
    description:
      "Deep home sanitization, move-in/move-out cleaning, and recurring domestic upkeep.",
    icon: "Sparkles",
    featured: true,
    image: "/images/categories/house-cleaning.jpg",
  },
  {
    name: "Car Detailing",
    description:
      "Mobile interior steam wash, paint correction, and ceramic coating at your doorstep.",
    icon: "Car",
    featured: true,
    image: "/images/categories/car-detailing.jpg",
  },
  {
    name: "Locksmith",
    description:
      "24/7 emergency unlocking, digital smart lock fitting, and grille lock replacement.",
    icon: "KeyRound",
    featured: true,
    image: "/images/categories/locksmith.jpg",
  },
  {
    name: "Painter",
    description:
      "Interior and exterior house painting with waterproofing primer and neat finishes.",
    icon: "PaintRoller",
    featured: false,
    image: "/images/categories/painter.png",
  },
  {
    name: "Handyman",
    description:
      "Furniture assembly, TV wall mounting, hinge repair, and odd jobs around the house.",
    icon: "Wrench",
    featured: false,
    image: "/images/categories/handyman.jpg",
  },
  {
    name: "Pest Control",
    description:
      "Termite barrier treatment, cockroach gel baiting, and safe residential fogging.",
    icon: "BugOff",
    featured: false,
    image: "/images/categories/pest-control.jpg",
  },
  {
    name: "Moving Services",
    description:
      "Lorry transport, protective wrapping, and careful condo/landed house relocations.",
    icon: "Truck",
    featured: false,
    image: "/images/categories/moving-services.jpg",
  },
  {
    name: "Landscaping & Gardening",
    description:
      "Turf trimming, tree pruning, outdoor drainage, and garden redesign.",
    icon: "Trees",
    featured: false,
    image: "/images/categories/landscaping-gardening.jpg",
  },
  {
    name: "Mechanic",
    description:
      "Mobile battery replacement, diagnostic scanning, brake pads, and routine servicing.",
    icon: "Car",
    featured: false,
    image: "/images/categories/mechanic.jpg",
  },
  {
    name: "Carpet & Upholstery Cleaning",
    description:
      "Deep steam extraction for carpets, fabric sofas, mattresses, and dining chairs.",
    icon: "Sparkles",
    featured: false,
    image: "/images/categories/carpet-upholstery-cleaning.png",
  },
  {
    name: "Flooring & Tiling",
    description:
      "Ceramic tile replacement, SPC vinyl plank installation, and regrouting.",
    icon: "Grid2x2",
    featured: false,
    image: "/images/categories/flooring-tiling.jpg",
  },
  {
    name: "Lawn Mowing & Maintenance",
    description:
      "Scheduled grass cutting, edging, weed removal, and green waste clearing.",
    icon: "Trees",
    featured: false,
    image: "/images/categories/lawn-mowing-maintenance.jpg",
  },
  {
    name: "Pool & Spa Services",
    description:
      "Pool skimming, water pH balancing, sand filter backwashing, and pump checks.",
    icon: "LifeBuoy",
    featured: false,
    image: "/images/categories/pool-spa-services.jpg",
  },
  {
    name: "Pressure Washing",
    description:
      "High-pressure moss and grime removal for car porches, driveways, and walls.",
    icon: "Waves",
    featured: false,
    image: "/images/categories/pressure-washing.jpg",
  },
  {
    name: "Roofing & Gutter Services",
    description:
      "Roof tile leak repairs, concrete slab waterproofing, and rain gutter clearing.",
    icon: "Home",
    featured: false,
    image: "/images/categories/roofing-gutter-services.jpg",
  },
  {
    name: "Window Cleaning",
    description:
      "Streak-free glass sliding door, high window, and frame track cleaning.",
    icon: "Sparkles",
    featured: false,
    image: "/images/categories/window-cleaning.jpg",
  },
  {
    name: "Windshield Repair",
    description:
      "Stone-chip resin repair and mobile windscreen replacement at your home or office.",
    icon: "Car",
    featured: false,
    image: "/images/categories/windshield-repair.jpg",
  },
];

const upsertUser = async (client, userSpec, passwordHash) => {
  const existing = await client.query(
    "SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1",
    [userSpec.email],
  );
  if (existing.rows.length > 0) {
    const id = existing.rows[0].id;
    await client.query(
      `UPDATE users
       SET name = $1, role = $2, verification_status = $3, phone_number = COALESCE(phone_number, $4)
       WHERE id = $5`,
      [
        userSpec.name,
        userSpec.role,
        userSpec.verification_status,
        userSpec.phone_number || null,
        id,
      ],
    );
    return id;
  }

  const inserted = await client.query(
    `INSERT INTO users (name, email, password, role, verification_status, phone_number)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      userSpec.name,
      userSpec.email,
      passwordHash,
      userSpec.role,
      userSpec.verification_status,
      userSpec.phone_number || null,
    ],
  );
  return inserted.rows[0].id;
};

const pickCategoryId = (categories, patterns) => {
  for (const pattern of patterns) {
    const match = categories.find((c) =>
      c.categoryname.toLowerCase().includes(pattern),
    );
    if (match) return match.categoryid;
  }
  return categories[0]?.categoryid || null;
};

export const seedDemoData = async () => {
  await runMigrations();
  ensureDemoAssets();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await withTransaction(async (client) => {
    const catCountRes = await client.query("SELECT count(*) FROM categories");
    if (Number(catCountRes.rows[0].count) === 0) {
      for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
        const cat = DEFAULT_CATEGORIES[i];
        const slug = cat.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        await client.query(
          `INSERT INTO categories (categoryname, description, category_image, slug, icon_name, is_featured, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            cat.name,
            cat.description,
            cat.image || null,
            slug,
            cat.icon,
            cat.featured,
            i + 1,
          ],
        );
      }
    } else {
      for (const cat of DEFAULT_CATEGORIES) {
        if (!cat.image) continue;
        await client.query(
          `UPDATE categories
           SET category_image = $1
           WHERE LOWER(categoryname) = LOWER($2)
             AND (category_image IS NULL OR BTRIM(category_image) = '')`,
          [cat.image, cat.name],
        );
      }
    }

    const categoriesRes = await client.query(
      "SELECT categoryid, categoryname FROM categories ORDER BY categoryid ASC",
    );
    const categories = categoriesRes.rows;

    const catPlumbing = pickCategoryId(categories, ["plumb"]);
    const catElectrical = pickCategoryId(categories, ["electr"]);
    const catHvac = pickCategoryId(categories, ["hvac", "aircon"]);
    const catCleaning = pickCategoryId(categories, ["house clean", "clean"]);
    const catDetailing = pickCategoryId(categories, ["car detail", "mechanic"]);
    const catLocksmith = pickCategoryId(categories, ["lock"]);
    const catHandyman = pickCategoryId(categories, ["handyman", "plumb"]);
    const catPainter = pickCategoryId(categories, ["paint"]);

    // 1. Core demo login users
    const demoClientId = await upsertUser(
      client,
      {
        name: "Aisyah Rahman",
        email: DEMO_ACCOUNTS.user,
        role: "user",
        verification_status: "unverified",
        phone_number: "012-345 6789",
      },
      passwordHash,
    );

    const secondClientId = await upsertUser(
      client,
      {
        name: "Daniel Tan",
        email: "daniel.client@mrtasky.my",
        role: "user",
        verification_status: "unverified",
        phone_number: "017-882 4102",
      },
      passwordHash,
    );

    const demoAdminId = await upsertUser(
      client,
      {
        name: "Nurul Huda (Admin)",
        email: DEMO_ACCOUNTS.admin,
        role: "admin",
        verification_status: "approved",
        phone_number: "011-2000 8810",
      },
      passwordHash,
    );

    // 2. Six rich Klang Valley verified demo providers
    const providerSpecs = [
      {
        name: "Hafiz Plumbing & Pipeworks",
        email: DEMO_ACCOUNTS.provider,
        phone: "012-918 4420",
        location: "Subang Jaya, Selangor",
        lat: 3.0738,
        lng: 101.5883,
        years: 9,
        radius: 30,
        response: 15,
        bio: "SPAN-familiar residential plumbing specialist handling concealed pipe leaks, instant water heater setups, pressure pump installations, and emergency drain clearing across Subang, PJ, and Shah Alam.",
        categories: [catPlumbing, catHandyman].filter(Boolean),
        rates: [
          { name: "Sink & Floor Trap Unclogging", price: 95 },
          { name: "Concealed Leak Inspection & Repair", price: 180 },
          { name: "Water Heater Installation", price: 150 },
          { name: "Water Booster Pump Setup", price: 320 },
        ],
      },
      {
        name: "Kavin Volt Electrical Services",
        email: "kl.electric@mrtasky.my",
        phone: "016-774 3319",
        location: "Petaling Jaya, Selangor",
        lat: 3.1073,
        lng: 101.6067,
        years: 11,
        radius: 25,
        response: 20,
        bio: "Suruhanjaya Tenaga wireman covering DB board upgrades, earth leakage trip diagnostics, ceiling fan mounting, and EV charger home circuit preparation.",
        categories: [catElectrical, catHandyman].filter(Boolean),
        rates: [
          { name: "ELCB / Power Trip Troubleshooting", price: 120 },
          { name: "Ceiling Fan & Lighting Install", price: 85 },
          { name: "13A / 15A Power Point Wiring", price: 110 },
          { name: "Full DB Box Upgrade", price: 650 },
        ],
      },
      {
        name: "BreezeTech Aircond & HVAC",
        email: "pj.aircon@mrtasky.my",
        phone: "019-552 8091",
        location: "Damansara Utama, PJ",
        lat: 3.1362,
        lng: 101.6215,
        years: 7,
        radius: 35,
        response: 25,
        bio: "Clean, mess-free chemical overhaul with canvas catch-bags, R32/R410A gas top-ups, and inverter PCB diagnostics for residential condos and landed homes.",
        categories: [catHvac].filter(Boolean),
        rates: [
          { name: "1.0–1.5HP Chemical Overhaul", price: 140 },
          { name: "2.0–2.5HP Chemical Overhaul", price: 180 },
          { name: "Gas Top-Up & Pressure Check", price: 90 },
          { name: "New Split Unit Installation", price: 280 },
        ],
      },
      {
        name: "Seri Kilau Home Care",
        email: "subang.clean@mrtasky.my",
        phone: "014-608 2190",
        location: "Bangsar South, Kuala Lumpur",
        lat: 3.1112,
        lng: 101.6666,
        years: 6,
        radius: 20,
        response: 15,
        bio: "Trained 2-person residential cleaning crew bringing HEPA vacuums and food-safe disinfectants for deep condo cleans, post-renovation dust removal, and move-in prep.",
        categories: [catCleaning].filter(Boolean),
        rates: [
          { name: "Standard 3-Hour Condo Clean", price: 135 },
          { name: "Deep Kitchen & Bathroom Sanitize", price: 220 },
          { name: "Move-In / Move-Out Full Clean", price: 360 },
        ],
      },
      {
        name: "Apex Mobile Detailing MY",
        email: "shahalam.auto@mrtasky.my",
        phone: "018-245 7711",
        location: "Setia Alam, Shah Alam",
        lat: 3.1008,
        lng: 101.4648,
        years: 5,
        radius: 30,
        response: 30,
        bio: "Doorstep car detailing van equipped with deionized rinse water, steam upholstery extraction, 1-step machine polish, and 3-year SiO2 ceramic protection.",
        categories: [catDetailing].filter(Boolean),
        rates: [
          { name: "Interior Steam & Leather Care", price: 160 },
          { name: "Exterior Wash + Clay & Sealant", price: 120 },
          { name: "1-Step Paint Correction & Ceramic", price: 580 },
        ],
      },
      {
        name: "SafeKey 24/7 Locksmith",
        email: "cheras.lock@mrtasky.my",
        phone: "013-903 1144",
        location: "Cheras, Kuala Lumpur",
        lat: 3.0955,
        lng: 101.7376,
        years: 8,
        radius: 30,
        response: 10,
        bio: "Non-destructive door unlocking, mortise lock replacements, smart digital lock installation, and condo access card duplication.",
        categories: [catLocksmith, catHandyman].filter(Boolean),
        rates: [
          { name: "Emergency Non-Destructive Unlock", price: 110 },
          { name: "Digital Smart Lock Installation", price: 240 },
          { name: "Main Grille & Deadbolt Replacement", price: 145 },
        ],
      },
    ];

    const seededProviders = [];

    for (const spec of providerSpecs) {
      const userId = await upsertUser(
        client,
        {
          name: spec.name,
          email: spec.email,
          role: "provider",
          verification_status: "approved",
          phone_number: spec.phone,
        },
        passwordHash,
      );

      const profileRes = await client.query(
        `INSERT INTO provider_profiles (
          user_id, phone_number, location, category_ids, service_rates,
          latitude, longitude, bio, years_experience, service_radius_km,
          is_available, response_time_mins
        )
        VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, TRUE, $11)
        ON CONFLICT (user_id) DO UPDATE SET
          phone_number = EXCLUDED.phone_number,
          location = EXCLUDED.location,
          category_ids = EXCLUDED.category_ids,
          service_rates = EXCLUDED.service_rates,
          latitude = EXCLUDED.latitude,
          longitude = EXCLUDED.longitude,
          bio = EXCLUDED.bio,
          years_experience = EXCLUDED.years_experience,
          service_radius_km = EXCLUDED.service_radius_km,
          response_time_mins = EXCLUDED.response_time_mins,
          updated_at = NOW()
        RETURNING profile_id`,
        [
          userId,
          spec.phone,
          spec.location,
          spec.categories,
          JSON.stringify(spec.rates),
          spec.lat,
          spec.lng,
          spec.bio,
          spec.years,
          spec.radius,
          spec.response,
        ],
      );

      const profileId = profileRes.rows[0].profile_id;
      seededProviders.push({ ...spec, userId, profileId });

      // Ensure an approved KYC record with demo portfolio photos exists for portfolio display
      const existingVer = await client.query(
        "SELECT verification_id FROM provider_verifications WHERE user_id = $1 AND status = 'approved' LIMIT 1",
        [userId],
      );
      if (existingVer.rows.length === 0) {
        await client.query(
          `INSERT INTO provider_verifications (
            user_id, full_name, id_front_path, id_back_path, id_selfie_path,
            experience_photos, status, admin_remarks, reviewed_by, reviewed_at
          )
          VALUES ($1, $2, 'demo-id-front.png', 'demo-id-back.png', 'demo-id-selfie.png', $3::jsonb, 'approved', 'Verified Malaysian IC and trade portfolio.', $4, NOW())`,
          [
            userId,
            spec.name,
            JSON.stringify([
              "/uploads/demo-portfolio-1.png",
              "/uploads/demo-portfolio-2.png",
            ]),
            demoAdminId,
          ],
        );
      }
    }

    // 3. Two sample pending KYC verifications for the Admin Review Console
    const pendingSpecs = [
      {
        name: "Farid Handyman Works",
        email: "pending.handyman@mrtasky.my",
        phone: "016-441 9082",
        fullName: "Muhammad Farid Bin Azman",
      },
      {
        name: "Lina Interior Coatings",
        email: "pending.painter@mrtasky.my",
        phone: "019-330 7612",
        fullName: "Azlina Binti Ismail",
      },
    ];

    for (const pending of pendingSpecs) {
      const uid = await upsertUser(
        client,
        {
          name: pending.name,
          email: pending.email,
          role: "provider",
          verification_status: "pending",
          phone_number: pending.phone,
        },
        passwordHash,
      );
      const exists = await client.query(
        "SELECT verification_id FROM provider_verifications WHERE user_id = $1 AND status = 'pending' LIMIT 1",
        [uid],
      );
      if (exists.rows.length === 0) {
        await client.query(
          `INSERT INTO provider_verifications (
            user_id, full_name, id_front_path, id_back_path, id_selfie_path,
            experience_photos, status
          )
          VALUES ($1, $2, 'demo-id-front.png', 'demo-id-back.png', 'demo-id-selfie.png', $3::jsonb, 'pending')`,
          [
            uid,
            pending.fullName,
            JSON.stringify([
              "/uploads/demo-portfolio-1.png",
              "/uploads/demo-portfolio-2.png",
            ]),
          ],
        );
      }
    }

    // 4. Seed realistic bookings across all states + messages + verified reviews
    const today = new Date();
    const offsetDate = (days) => {
      const d = new Date(today.getTime() + days * 86400000);
      return d.toISOString().slice(0, 10);
    };

    const bookingSpecs = [
      {
        code: "TSK-2026-1001",
        clientId: demoClientId,
        provider: seededProviders[0],
        categoryId: catPlumbing,
        serviceName: "Concealed Leak Inspection & Repair",
        price: 180,
        date: offsetDate(-12),
        slot: "09:00 - 11:00",
        address: "Unit 14-05, USJ 11 Residences, Subang Jaya",
        notes: "Slow water stain appearing beneath kitchen sink cabinet.",
        status: "completed",
        review: {
          rating: 5,
          comment:
            "Hafiz arrived 10 minutes early, isolated the worn braided hose in minutes, and pressure-tested everything cleanly. Pricing matched the RM 180 quote exactly.",
          reply:
            "Thank you Aisyah! Glad we caught the valve leak before it damaged the cabinet.",
        },
        messages: [
          {
            fromProvider: false,
            body: "Hi Hafiz, guardhouse needs your plate number at USJ 11.",
          },
          {
            fromProvider: true,
            body: "Noted Aisyah, on my way now with spare angle valves and sealant.",
          },
        ],
      },
      {
        code: "TSK-2026-1002",
        clientId: secondClientId,
        provider: seededProviders[0],
        categoryId: catPlumbing,
        serviceName: "Water Heater Installation",
        price: 150,
        date: offsetDate(-7),
        slot: "14:00 - 16:00",
        address: "No. 28 Jalan SS15/4B, Subang Jaya",
        notes: "Replacing existing Panasonic heater in master bathroom.",
        status: "completed",
        review: {
          rating: 5,
          comment:
            "Neat silicone finish and tested the built-in ELCB before leaving. Highly recommended.",
          reply: null,
        },
      },
      {
        code: "TSK-2026-1003",
        clientId: demoClientId,
        provider: seededProviders[0],
        categoryId: catPlumbing,
        serviceName: "Sink & Floor Trap Unclogging",
        price: 95,
        date: offsetDate(2),
        slot: "11:00 - 13:00",
        address: "Unit 14-05, USJ 11 Residences, Subang Jaya",
        notes: "Yard floor trap draining slowly after laundry spin.",
        status: "accepted",
        messages: [
          {
            fromProvider: true,
            body: "Booking confirmed for 11:00 AM. I will bring the motorized drain auger.",
          },
        ],
      },
      {
        code: "TSK-2026-1004",
        clientId: secondClientId,
        provider: seededProviders[0],
        categoryId: catPlumbing,
        serviceName: "Water Booster Pump Setup",
        price: 320,
        date: offsetDate(4),
        slot: "09:00 - 11:00",
        address: "No. 9 Jalan Putra Harmoni, Putra Heights",
        notes: "Low shower pressure on upper floor bedrooms.",
        status: "pending",
      },
      {
        code: "TSK-2026-1005",
        clientId: demoClientId,
        provider: seededProviders[1],
        categoryId: catElectrical,
        serviceName: "ELCB / Power Trip Troubleshooting",
        price: 120,
        date: offsetDate(-9),
        slot: "11:00 - 13:00",
        address: "Unit 14-05, USJ 11 Residences, Subang Jaya",
        notes: "Breaker trips whenever oven and kettle run together.",
        status: "completed",
        review: {
          rating: 5,
          comment:
            "Kavin traced a faulty neutral wire in the kitchen isolator quickly and explained everything clearly.",
          reply: "Appreciate the kind words, Aisyah. Stay safe!",
        },
      },
      {
        code: "TSK-2026-1006",
        clientId: secondClientId,
        provider: seededProviders[2],
        categoryId: catHvac,
        serviceName: "1.0–1.5HP Chemical Overhaul",
        price: 140,
        date: offsetDate(-5),
        slot: "09:00 - 11:00",
        address: "B-12-03 Pelangi Damansara, Petaling Jaya",
        notes: "Master bedroom unit dripping condensation.",
        status: "completed",
        review: {
          rating: 4,
          comment:
            "Thorough coil wash with zero splash on the wall. Cooling feels brand new.",
          reply: "Thanks Daniel! Recommend servicing every 6 months.",
        },
      },
      {
        code: "TSK-2026-1007",
        clientId: demoClientId,
        provider: seededProviders[3],
        categoryId: catCleaning,
        serviceName: "Standard 3-Hour Condo Clean",
        price: 135,
        date: offsetDate(-3),
        slot: "14:00 - 16:00",
        address: "Unit 14-05, USJ 11 Residences, Subang Jaya",
        notes: "Focus on kitchen hood grease and glass sliding doors.",
        status: "completed",
        review: {
          rating: 5,
          comment:
            "Spotless bathrooms and streaks-free glass doors. Both cleaners were polite and thorough.",
          reply: "Thank you for trusting Seri Kilau!",
        },
      },
      {
        code: "TSK-2026-1008",
        clientId: secondClientId,
        provider: seededProviders[4],
        categoryId: catDetailing,
        serviceName: "Interior Steam & Leather Care",
        price: 160,
        date: offsetDate(-6),
        slot: "16:00 - 18:00",
        address: "18 Jalan Setia Impian, Setia Alam",
        notes: "Coffee spill on front passenger seat.",
        status: "completed",
        review: {
          rating: 5,
          comment:
            "Stain is 100% gone and the cabin smells neutral and fresh, not overly perfumed.",
          reply: null,
        },
      },
      {
        code: "TSK-2026-1009",
        clientId: demoClientId,
        provider: seededProviders[5],
        categoryId: catLocksmith,
        serviceName: "Digital Smart Lock Installation",
        price: 240,
        date: offsetDate(-15),
        slot: "11:00 - 13:00",
        address: "Unit 14-05, USJ 11 Residences, Subang Jaya",
        notes: "Installing fingerprint mortise lock on timber main door.",
        status: "completed",
        review: {
          rating: 5,
          comment:
            "Precision wood mortising with zero splintering, plus helped pair all PIN codes before leaving.",
          reply: "Thanks Aisyah, enjoy keyless entry!",
        },
      },
      {
        code: "TSK-2026-1010",
        clientId: demoClientId,
        provider: seededProviders[2],
        categoryId: catHvac,
        serviceName: "Gas Top-Up & Pressure Check",
        price: 90,
        date: offsetDate(1),
        slot: "14:00 - 16:00",
        address: "Unit 14-05, USJ 11 Residences, Subang Jaya",
        notes: "Living room aircond blowing slightly warm air.",
        status: "in_progress",
      },
    ];

    for (const b of bookingSpecs) {
      let bookingId;
      const existingBooking = await client.query(
        "SELECT booking_id FROM bookings WHERE booking_code = $1",
        [b.code],
      );
      if (existingBooking.rows.length > 0) {
        bookingId = existingBooking.rows[0].booking_id;
      } else {
        const ins = await client.query(
          `INSERT INTO bookings (
            booking_code, client_id, provider_id, provider_profile_id, category_id,
            service_name, quoted_price, scheduled_date, scheduled_slot,
            service_address, notes, status
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          RETURNING booking_id`,
          [
            b.code,
            b.clientId,
            b.provider.userId,
            b.provider.profileId,
            b.categoryId,
            b.serviceName,
            b.price,
            b.date,
            b.slot,
            b.address,
            b.notes,
            b.status,
          ],
        );
        bookingId = ins.rows[0].booking_id;

        if (b.messages) {
          for (const msg of b.messages) {
            await client.query(
              `INSERT INTO booking_messages (booking_id, sender_id, body)
               VALUES ($1, $2, $3)`,
              [
                bookingId,
                msg.fromProvider ? b.provider.userId : b.clientId,
                msg.body,
              ],
            );
          }
        }
      }

      if (b.review) {
        await client.query(
          `INSERT INTO reviews (
            booking_id, client_id, provider_id, provider_profile_id,
            rating, comment, provider_reply, provider_replied_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          ON CONFLICT (booking_id) DO NOTHING`,
          [
            bookingId,
            b.clientId,
            b.provider.userId,
            b.provider.profileId,
            b.review.rating,
            b.review.comment,
            b.review.reply,
            b.review.reply ? new Date() : null,
          ],
        );
      }
    }

    // 5. Recalculate accurate ratings & completed counts for demo providers
    for (const prov of seededProviders) {
      await client.query(
        `UPDATE provider_profiles p
         SET
           avg_rating = COALESCE((SELECT ROUND(AVG(r.rating)::numeric, 2) FROM reviews r WHERE r.provider_profile_id = p.profile_id), 0.00),
           review_count = (SELECT COUNT(*)::int FROM reviews r WHERE r.provider_profile_id = p.profile_id),
           completed_jobs_count = GREATEST(
             COALESCE(p.completed_jobs_count, 0),
             (SELECT COUNT(*)::int FROM bookings b WHERE b.provider_profile_id = p.profile_id AND b.status = 'completed')
           )
         WHERE p.profile_id = $1`,
        [prov.profileId],
      );
    }

    // 6. Demo client favorites
    for (const prov of [seededProviders[0], seededProviders[2]]) {
      await client.query(
        `INSERT INTO favorites (client_id, provider_profile_id)
         VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [demoClientId, prov.profileId],
      );
    }

    // 7. Sample notifications (only if none exist for user yet)
    const seedNotification = async (userId, type, title, body, linkUrl) => {
      const existing = await client.query(
        "SELECT 1 FROM notifications WHERE user_id = $1 AND title = $2 LIMIT 1",
        [userId, title],
      );
      if (existing.rows.length === 0) {
        await client.query(
          `INSERT INTO notifications (user_id, type, title, body, link_url)
           VALUES ($1, $2, $3, $4, $5)`,
          [userId, type, title, body, linkUrl],
        );
      }
    };

    await seedNotification(
      demoClientId,
      "booking_status",
      "Booking TSK-2026-1003 accepted",
      "Hafiz Plumbing & Pipeworks confirmed your 11:00 - 13:00 appointment.",
      "/bookings",
    );
    await seedNotification(
      seededProviders[0].userId,
      "booking_created",
      "New booking request TSK-2026-1004",
      "Daniel Tan requested Water Booster Pump Setup in Putra Heights.",
      "/dashboard",
    );
    await seedNotification(
      demoAdminId,
      "verification_submitted",
      "2 provider KYC applications pending review",
      "Review submitted ID documents and trade portfolios in the Verification Console.",
      "/admin/verifications",
    );
  });
};

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  seedDemoData()
    .then(async () => {
      console.log("Demo showcase data seeded successfully.");
      await pool.end();
    })
    .catch(async (err) => {
      console.error("Seeding failed:", err);
      await pool.end();
      process.exit(1);
    });
}
