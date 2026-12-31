import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calculator,
  Car,
  Check,
  Clock,
  Droplets,
  Minus,
  Plus,
  Sparkles,
  Tag,
  Wind,
} from "lucide-react";
import type { Category } from "../../types/models";
import { useLanguage, type TranslationKey } from "../../context/LanguageContext";
import { formatRm } from "../../lib/format";
import { Button } from "../../components/ui/Button";

type BundleId = "aircond" | "cleaning" | "plumbing" | "car";

interface BundleAddOn {
  id: string;
  label: Record<"en" | "ms" | "zh", string>;
  price: number;
  perUnit?: boolean;
}

interface BundlePreset {
  id: BundleId;
  tabKey: TranslationKey;
  categoryMatch: string;
  icon: typeof Wind;
  unitLabel: Record<"en" | "ms" | "zh", string>;
  basePricePerUnit: number;
  hoursPerUnit: number;
  maxUnits: number;
  addOns: BundleAddOn[];
}

const BUNDLES: BundlePreset[] = [
  {
    id: "aircond",
    tabKey: "bundle.tabAircond",
    categoryMatch: "hvac",
    icon: Wind,
    unitLabel: {
      en: "Aircond units (1.0HP – 2.0HP)",
      ms: "Unit aircond (1.0HP – 2.0HP)",
      zh: "冷气机数量 (1.0HP – 2.0HP)",
    },
    basePricePerUnit: 95,
    hoursPerUnit: 0.75,
    maxUnits: 8,
    addOns: [
      {
        id: "chemical",
        label: {
          en: "Full Chemical Overhaul (+RM 55/unit)",
          ms: "Cucikan Kimia Penuh (+RM 55/unit)",
          zh: "深度药水清洗 (+RM 55/台)",
        },
        price: 55,
        perUnit: true,
      },
      {
        id: "gas",
        label: {
          en: "R32 / R410A Gas Top-Up (+RM 60/unit)",
          ms: "Tambah Gas R32 / R410A (+RM 60/unit)",
          zh: "补充 R32 / R410A 雪种 (+RM 60/台)",
        },
        price: 60,
        perUnit: true,
      },
      {
        id: "drain",
        label: {
          en: "Drain Pipe Flush (+RM 40 flat)",
          ms: "Cuci Saluran Air (+RM 40 tetap)",
          zh: "排水管高压疏通 (+RM 40 固定)",
        },
        price: 40,
      },
    ],
  },
  {
    id: "cleaning",
    tabKey: "bundle.tabCleaning",
    categoryMatch: "house cleaning",
    icon: Sparkles,
    unitLabel: {
      en: "Service hours (2-cleaner crew)",
      ms: "Jam servis (pasukan 2 pencuci)",
      zh: "保洁时长（2人专业团队）",
    },
    basePricePerUnit: 55,
    hoursPerUnit: 1,
    maxUnits: 8,
    addOns: [
      {
        id: "kitchen",
        label: {
          en: "Deep Kitchen & Hood Degreasing (+RM 75)",
          ms: "Cucikan Minyak Dapur & Hud (+RM 75)",
          zh: "厨房与抽油烟机深度去油 (+RM 75)",
        },
        price: 75,
      },
      {
        id: "fridge",
        label: {
          en: "Fridge & Oven Interior Clean (+RM 45)",
          ms: "Cucikan Dalaman Peti Sejuk & Ketuhar (+RM 45)",
          zh: "冰箱与烤箱内部清洁 (+RM 45)",
        },
        price: 45,
      },
      {
        id: "supplies",
        label: {
          en: "Bring Eco-Safe Tools & Vacuum (+RM 30)",
          ms: "Bawa Peralatan & Vakum Mesra Alam (+RM 30)",
          zh: "自带环保清洁剂与吸尘器 (+RM 30)",
        },
        price: 30,
      },
    ],
  },
  {
    id: "plumbing",
    tabKey: "bundle.tabPlumbing",
    categoryMatch: "plumbing",
    icon: Droplets,
    unitLabel: {
      en: "Fixtures / repair points",
      ms: "Bilangan titik paip / pembaikan",
      zh: "维修点 / 水喉数量",
    },
    basePricePerUnit: 90,
    hoursPerUnit: 0.8,
    maxUnits: 6,
    addOns: [
      {
        id: "heater",
        label: {
          en: "Instant Water Heater Installation (+RM 130)",
          ms: "Pemasangan Pemanas Air (+RM 130)",
          zh: "即热式热水器安装 (+RM 130)",
        },
        price: 130,
      },
      {
        id: "leak",
        label: {
          en: "Concealed Pressure Leak Test (+RM 95)",
          ms: "Ujian Tekanan Kebocoran Tersembunyi (+RM 95)",
          zh: "暗管加压测漏检测 (+RM 95)",
        },
        price: 95,
      },
    ],
  },
  {
    id: "car",
    tabKey: "bundle.tabCar",
    categoryMatch: "car detailing",
    icon: Car,
    unitLabel: {
      en: "Vehicles (Sedan / SUV / MPV)",
      ms: "Bilangan kenderaan (Sedan / SUV / MPV)",
      zh: "车辆数量 (轿车 / SUV / MPV)",
    },
    basePricePerUnit: 135,
    hoursPerUnit: 1.5,
    maxUnits: 4,
    addOns: [
      {
        id: "polish",
        label: {
          en: "2-Stage Paint Polish (+RM 160/car)",
          ms: "Pengilatan Cat 2-Tahap (+RM 160/kereta)",
          zh: "双阶段车漆抛光 (+RM 160/辆)",
        },
        price: 160,
        perUnit: true,
      },
      {
        id: "ceramic",
        label: {
          en: "9H Ceramic Sealant Coat (+RM 220/car)",
          ms: "Salutan Seramik 9H (+RM 220/kereta)",
          zh: "9H 纳米镀晶保护 (+RM 220/辆)",
        },
        price: 220,
        perUnit: true,
      },
      {
        id: "sanitize",
        label: {
          en: "Cabin Ozone & Nano Mist (+RM 45/car)",
          ms: "Sanitasi Ozon & Nano Mist (+RM 45/kereta)",
          zh: "车厢臭氧除味杀菌 (+RM 45/辆)",
        },
        price: 45,
        perUnit: true,
      },
    ],
  },
];

export const ServiceBundleEstimator: React.FC<{ categories: Category[] }> = ({
  categories,
}) => {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const [activeId, setActiveId] = useState<BundleId>("aircond");
  const [units, setUnits] = useState(2);
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>(["chemical"]);

  const preset = BUNDLES.find((b) => b.id === activeId) || BUNDLES[0];

  const handleTabChange = (nextId: BundleId) => {
    setActiveId(nextId);
    setUnits(nextId === "car" ? 1 : 2);
    setSelectedAddOns([]);
  };

  const toggleAddOn = (id: string) => {
    setSelectedAddOns((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const calculation = useMemo(() => {
    const baseTotal = preset.basePricePerUnit * units;
    const addOnTotal = preset.addOns
      .filter((a) => selectedAddOns.includes(a.id))
      .reduce((sum, a) => sum + (a.perUnit ? a.price * units : a.price), 0);
    const subtotal = baseTotal + addOnTotal;
    const discount = units >= 3 ? Math.round(subtotal * 0.1) : 0;
    const finalTotal = subtotal - discount;
    const hours = Math.max(1, Math.round(preset.hoursPerUnit * units * 2) / 2);
    return { subtotal, discount, finalTotal, hours };
  }, [preset, units, selectedAddOns]);

  const handleExploreBundle = () => {
    const matchedCat = categories.find((c) =>
      c.categoryname.toLowerCase().includes(preset.categoryMatch),
    );
    if (matchedCat) {
      navigate(`/services/${matchedCat.categoryid}`);
    } else {
      navigate(`/services?q=${encodeURIComponent(preset.categoryMatch)}`);
    }
  };

  return (
    <section className="container-wide py-14 lg:py-18">
      <div className="rounded-3xl glass-surface-strong p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EBF3FF] border border-[#0D6EFD]/25 text-xs font-bold text-[#0B5ED7]">
              <Calculator size={14} /> {t("bundle.badge")}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
              {t("bundle.title")}
            </h2>
            <p className="text-sm sm:text-[15px] text-[#435970] leading-relaxed">
              {t("bundle.subtitle")}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={t("bundle.badge")}
            className="flex flex-wrap gap-2"
          >
            {BUNDLES.map((item) => {
              const Icon = item.icon;
              const active = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(item.id)}
                  className={`min-h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border transition-all cursor-pointer ${
                    active
                      ? "bg-[#0F2942] text-white border-[#0F2942] shadow-xs"
                      : "glass-surface text-[#435970] hover:border-[#0D6EFD] hover:text-[#0F2942]"
                  }`}
                >
                  <Icon size={15} /> {t(item.tabKey)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left 7 Cols: Controls */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl glass-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#62778C]">
                  {t("bundle.unitsLabel")}
                </p>
                <p className="text-base font-bold text-[#0F2942] mt-0.5">
                  {preset.unitLabel[language]}
                </p>
                <p className="text-xs text-[#435970] mt-0.5 tabular-nums-strict">
                  {formatRm(preset.basePricePerUnit, language)} / unit
                </p>
              </div>

              <div className="inline-flex items-center gap-3 self-start sm:self-auto">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={units <= 1}
                  onClick={() => setUnits((u) => Math.max(1, u - 1))}
                  className="min-w-11 min-h-11 rounded-xl border border-[#D8E2EC] bg-white hover:border-[#0D6EFD] text-[#0F2942] flex items-center justify-center cursor-pointer disabled:opacity-40"
                >
                  <Minus size={16} />
                </button>
                <span className="w-10 text-center text-xl font-extrabold text-[#0F2942] tabular-nums-strict">
                  {units}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={units >= preset.maxUnits}
                  onClick={() =>
                    setUnits((u) => Math.min(preset.maxUnits, u + 1))
                  }
                  className="min-w-11 min-h-11 rounded-xl border border-[#D8E2EC] bg-white hover:border-[#0D6EFD] text-[#0F2942] flex items-center justify-center cursor-pointer disabled:opacity-40"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold text-[#435970]">
                {t("bundle.addOnsLabel")}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {preset.addOns.map((addOn) => {
                  const checked = selectedAddOns.includes(addOn.id);
                  return (
                    <button
                      key={addOn.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleAddOn(addOn.id)}
                      className={`min-h-14 px-4 py-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        checked
                          ? "bg-[#EBF3FF] border-[#0D6EFD] text-[#0F2942] ring-2 ring-[#0D6EFD]/15"
                          : "glass-surface text-[#435970] hover:border-[#0D6EFD]/50"
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-semibold leading-snug">
                        {addOn.label[language]}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border ${
                          checked
                            ? "bg-[#0D6EFD] border-[#0D6EFD] text-white"
                            : "border-[#B8C7D8] bg-white"
                        }`}
                      >
                        {checked && <Check size={14} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Live Itemized Total Card */}
          <div className="lg:col-span-5 rounded-2xl bg-[#0F2942] text-white p-6 space-y-5 border border-white/15 shadow-[var(--shadow-lg)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#CBD5E1]">
                {t("bundle.estimatedTotal")}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#93C5FD] tabular-nums-strict">
                <Clock size={13} />
                {t("bundle.estimatedDuration", { hours: calculation.hours })}
              </span>
            </div>

            <div>
              <p className="text-4xl font-extrabold tracking-tight tabular-nums-strict">
                {formatRm(calculation.finalTotal, language)}
              </p>
              {calculation.discount > 0 && (
                <div className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-full bg-[#0F766E]/35 border border-[#5EEAD4]/40 text-xs font-semibold text-[#99F6E4]">
                  <Tag size={12} />
                  {t("bundle.discountApplied", {
                    amount: formatRm(calculation.discount, language),
                  })}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-white/15">
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={handleExploreBundle}
              >
                {t("bundle.findProsCta")} <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
