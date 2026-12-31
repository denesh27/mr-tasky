import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Edit3, FolderKanban, Plus, Search, Trash2 } from "lucide-react";
import { api, getApiErrorMessage, resolveMediaUrl } from "../../lib/api";
import { CategoryIcon } from "../../lib/categoryIcons";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import type { Category } from "../../types/models";
import { PageMeta } from "../../components/layout/PageMeta";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorState } from "../../components/ui/ErrorState";
import { Modal } from "../../components/ui/Modal";
import { SafeImage } from "../../components/ui/SafeImage";
import { Skeleton } from "../../components/ui/Skeleton";
import { CategoryFormModal } from "./CategoryFormModal";

export const AdminCategoriesPage: React.FC = () => {
  const { t, localizeCategory } = useLanguage();
  const { toast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deletingTarget, setDeletingTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<Category[]>("/api/category");
      setCategories(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load categories."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.categoryname.toLowerCase().includes(q) ||
        c.categoryid.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q),
    );
  }, [categories, search]);

  const confirmDelete = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/category/${deletingTarget.categoryid}`);
      toast.success(`Deleted "${deletingTarget.categoryname}"`);
      setCategories((prev) =>
        prev.filter((c) => c.categoryid !== deletingTarget.categoryid),
      );
      setDeletingTarget(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Unable to delete category."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageMeta title="Manage Categories" />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight">
            {t("admin.categoriesTitle")}
          </h1>
          <p className="text-sm text-[#435970] mt-1">
            {t("admin.categoriesSubtitle", { count: categories.length })}
          </p>
        </div>

        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus size={17} /> {t("admin.addCategory")}
        </Button>
      </div>

      <div className="rounded-2xl glass-surface overflow-hidden">
        <div className="p-4 border-b border-[#D8E2EC]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#435970] tabular-nums-strict">
            {t("admin.showingCategories", {
              shown: filtered.length,
              total: categories.length,
            })}
          </p>
          <div className="relative w-full sm:w-72">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#62778C]"
            />
            <label htmlFor="admin-cat-search" className="sr-only">
              {t("admin.searchCategoriesPlaceholder")}
            </label>
            <input
              id="admin-cat-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("admin.searchCategoriesPlaceholder")}
              className="w-full min-h-10 pl-9 pr-3.5 rounded-xl border border-[#D8E2EC] bg-[#F7F9FC] focus:bg-white focus:border-[#0D6EFD] text-sm text-[#0F2942]"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState message={error} onRetry={loadCategories} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FolderKanban size={24} />}
              title="No matching categories"
              description="Try a different search term or add a new service category."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F9FC] border-b border-[#EEF3F8] text-xs font-semibold text-[#62778C]">
                  <th className="py-3 px-4">{t("admin.colCode")}</th>
                  <th className="py-3 px-4">{t("admin.colCategory")}</th>
                  <th className="py-3 px-4">{t("admin.colVerifiedPros")}</th>
                  <th className="py-3 px-4">{t("admin.colPlacement")}</th>
                  <th className="py-3 px-4 text-right">{t("admin.colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F8]">
                {filtered.map((cat) => {
                  const imgUrl = resolveMediaUrl(cat.category_image);
                  const loc = localizeCategory(cat);
                  return (
                    <tr key={cat.categoryid} className="hover:bg-[#F7F9FC]">
                      <td className="py-3.5 px-4 font-mono-code text-xs font-semibold text-[#62778C] whitespace-nowrap">
                        {cat.categoryid}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl border border-[#D8E2EC] bg-[#EEF3F8] overflow-hidden flex items-center justify-center shrink-0">
                            <SafeImage
                              src={imgUrl}
                              alt={loc.name}
                              fallback={
                                <CategoryIcon
                                  name={cat.icon_name}
                                  size={18}
                                  className="text-[#0F2942]"
                                />
                              }
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#0F2942]">
                              {loc.name}
                            </p>
                            <p className="text-xs text-[#62778C] line-clamp-1 max-w-md">
                              {loc.description || "—"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#0F2942] tabular-nums-strict">
                        {cat.verified_provider_count}
                      </td>
                      <td className="py-3.5 px-4">
                        {cat.is_featured ? (
                          <Badge tone="blue">{t("admin.featuredBadge")}</Badge>
                        ) : (
                          <Badge tone="neutral">
                            {t("admin.standardBadge")}
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            aria-label={`Edit ${cat.categoryname}`}
                            onClick={() => {
                              setEditing(cat);
                              setFormOpen(true);
                            }}
                            className="min-w-10 min-h-10 rounded-xl border border-[#D8E2EC] text-[#435970] hover:border-[#0D6EFD] hover:text-[#0B5ED7] flex items-center justify-center cursor-pointer"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${cat.categoryname}`}
                            onClick={() => setDeletingTarget(cat)}
                            className="min-w-10 min-h-10 rounded-xl border border-[#D8E2EC] text-[#62778C] hover:border-[#DC2626] hover:text-[#DC2626] hover:bg-[#FEF2F2] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CategoryFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        category={editing}
        onSaved={loadCategories}
      />

      <Modal
        isOpen={Boolean(deletingTarget)}
        onClose={() => setDeletingTarget(null)}
        title={`Delete "${deletingTarget?.categoryname}"?`}
        subtitle="Existing bookings remain intact, and this category will be removed from public discovery."
        size="sm"
      >
        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="outline" onClick={() => setDeletingTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={confirmDelete}>
            Delete category
          </Button>
        </div>
      </Modal>
    </div>
  );
};
