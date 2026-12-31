import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import type { Category } from "../../types/models";
import { useLanguage } from "../../context/LanguageContext";
import { CategoryIcon } from "../../lib/categoryIcons";
import { resolveMediaUrl } from "../../lib/api";

interface CategoryBentoProps {
  categories: Category[];
}

const CategoryImageThumb: React.FC<{ category: Category; altText: string }> = ({
  category,
  altText,
}) => {
  const [failed, setFailed] = useState(false);
  const url = resolveMediaUrl(category.category_image);

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={altText}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    );
  }

  return (
    <div className="w-full h-full bg-[#E9F0F8] flex items-center justify-center text-[#0F2942]">
      <CategoryIcon name={category.icon_name} size={32} />
    </div>
  );
};

export const CategoryBento: React.FC<CategoryBentoProps> = ({ categories }) => {
  const { t, localizeCategory } = useLanguage();
  const [filterText, setFilterText] = useState("");
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => {
      const loc = localizeCategory(c);
      return (
        c.categoryname.toLowerCase().includes(q) ||
        loc.name.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        loc.description.toLowerCase().includes(q)
      );
    });
  }, [categories, filterText, localizeCategory]);

  const visible =
    showAll || filterText.trim().length > 0 ? filtered : filtered.slice(0, 10);

  return (
    <section className="container-wide py-16 lg:py-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
            {t("categories.title")}
          </h2>
          <p className="text-[15px] text-[#435970] mt-1.5 max-w-2xl">
            {t("categories.subtitle")}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#62778C]"
          />
          <label htmlFor="category-quick-filter" className="sr-only">
            {t("categories.filterLabel")}
          </label>
          <input
            id="category-quick-filter"
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={t("categories.filterPlaceholder", {
              count: categories.length || 20,
            })}
            className="w-full min-h-11 pl-10 pr-3.5 rounded-xl glass-surface text-sm font-medium text-[#0F2942] placeholder:text-[#62778C] focus:bg-white focus:border-[#0D6EFD]"
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl glass-surface p-10 text-center">
          <p className="text-sm font-semibold text-[#0F2942]">
            {t("categories.noMatch", { query: filterText })}
          </p>
          <button
            type="button"
            onClick={() => setFilterText("")}
            className="mt-3 text-sm font-semibold text-[#0B5ED7] hover:underline cursor-pointer"
          >
            {t("categories.resetFilter")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
          {visible.map((cat, index) => {
            const isHeroTile =
              !filterText && !showAll && (index === 0 || index === 1);
            const loc = localizeCategory(cat);
            return (
              <Link
                key={cat.categoryid}
                to={`/services/${cat.categoryid}`}
                className={`group relative rounded-2xl glass-surface overflow-hidden hover:border-[#0D6EFD]/50 hover:shadow-[var(--shadow-lg)] hover:-translate-y-0.5 transition-all no-underline flex flex-col ${
                  isHeroTile ? "sm:col-span-2" : ""
                }`}
              >
                <div
                  className={`relative overflow-hidden bg-[#E9F0F8] ${
                    isHeroTile ? "h-52" : "h-40"
                  }`}
                >
                  <CategoryImageThumb category={cat} altText={loc.name} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F2942]/75 via-[#0F2942]/18 to-transparent" />
                  <div className="absolute top-3 left-3 w-9 h-9 rounded-xl glass-surface-strong text-[#0F2942] flex items-center justify-center">
                    <CategoryIcon name={cat.icon_name} size={18} />
                  </div>
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full glass-dark text-white text-xs font-semibold tabular-nums-strict">
                    {cat.verified_provider_count}{" "}
                    {cat.verified_provider_count === 1
                      ? t("categories.proSingular")
                      : t("categories.proPlural")}
                  </span>
                </div>

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#0F2942] group-hover:text-[#0B5ED7] transition-colors">
                      {loc.name}
                    </h3>
                    <p className="text-xs text-[#435970] mt-1 line-clamp-2 leading-relaxed">
                      {loc.description || t("categories.defaultDesc")}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5ED7] pt-1">
                    {t("categories.exploreProviders")}
                    <ArrowRight
                      size={14}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {!filterText && categories.length > 10 && (
        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="min-h-11 px-6 rounded-xl glass-surface hover:bg-white hover:border-[#0D6EFD] text-sm font-semibold text-[#0F2942] hover:text-[#0B5ED7] transition-colors cursor-pointer"
          >
            {showAll
              ? t("categories.showFewer")
              : t("categories.viewAll", { count: categories.length })}
          </button>
        </div>
      )}
    </section>
  );
};
