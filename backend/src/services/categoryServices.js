import { query } from "../db/pool.js";
import { storageService } from "./storageService.js";

const makeSlug = (name) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const getCategories = async ({ q = "", featured = false } = {}) => {
  const params = [];
  const clauses = [];

  if (q && q.trim()) {
    params.push(`%${q.trim()}%`);
    clauses.push(
      `(c.categoryname ILIKE $${params.length} OR COALESCE(c.description, '') ILIKE $${params.length})`,
    );
  }

  if (featured) {
    clauses.push("c.is_featured = TRUE");
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";

  const { rows } = await query(
    `SELECT
       c.categoryid,
       c.categoryname,
       c.description,
       c.category_image,
       c.slug,
       COALESCE(c.icon_name, 'Wrench') AS icon_name,
       COALESCE(c.is_featured, FALSE) AS is_featured,
       COALESCE(c.sort_order, 0) AS sort_order,
       COUNT(DISTINCT CASE WHEN u.verification_status = 'approved' THEN p.profile_id END)::int AS verified_provider_count
     FROM categories c
     LEFT JOIN provider_profiles p
       ON c.categoryid = ANY(p.category_ids)
     LEFT JOIN users u
       ON u.id = p.user_id
     ${whereSql}
     GROUP BY c.categoryid
     ORDER BY c.is_featured DESC, c.sort_order ASC, c.categoryname ASC`,
    params,
  );

  return rows;
};

export const createCategory = async ({
  categoryname,
  description,
  category_image = null,
  icon_name = "Wrench",
  is_featured = false,
}) => {
  const slug = makeSlug(categoryname);
  const { rows } = await query(
    `INSERT INTO categories (categoryname, description, category_image, slug, icon_name, is_featured)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING categoryid, categoryname, description, category_image, slug, icon_name, is_featured, sort_order`,
    [categoryname.trim(), description.trim(), category_image, slug, icon_name, Boolean(is_featured)],
  );
  return { ...rows[0], verified_provider_count: 0 };
};

export const updateCategory = async (categoryid, data) => {
  const existing = await query(
    "SELECT category_image FROM categories WHERE categoryid = $1",
    [categoryid],
  );
  if (existing.rows.length === 0) return null;

  const slug = data.categoryname ? makeSlug(data.categoryname) : null;
  const { rows } = await query(
    `UPDATE categories
     SET
       categoryname = COALESCE($1, categoryname),
       description = COALESCE($2, description),
       category_image = COALESCE($3, category_image),
       slug = COALESCE($4, slug),
       icon_name = COALESCE($5, icon_name),
       is_featured = COALESCE($6, is_featured)
     WHERE categoryid = $7
     RETURNING categoryid, categoryname, description, category_image, slug, icon_name, is_featured, sort_order`,
    [
      data.categoryname ? data.categoryname.trim() : null,
      data.description !== undefined ? data.description.trim() : null,
      data.category_image || null,
      slug,
      data.icon_name || null,
      data.is_featured !== undefined ? Boolean(data.is_featured) : null,
      categoryid,
    ],
  );

  if (
    data.category_image &&
    existing.rows[0].category_image &&
    existing.rows[0].category_image !== data.category_image
  ) {
    storageService.deletePublicFile(existing.rows[0].category_image);
  }

  return rows[0];
};

export const deleteCategory = async (categoryid) => {
  const { rows } = await query(
    "DELETE FROM categories WHERE categoryid = $1 RETURNING category_image",
    [categoryid],
  );
  if (rows.length === 0) return false;
  if (rows[0].category_image) {
    storageService.deletePublicFile(rows[0].category_image);
  }
  return true;
};
