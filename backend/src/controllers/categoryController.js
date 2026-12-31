import { z } from "zod";
import * as categoryService from "../services/categoryServices.js";
import { storageService } from "../services/storageService.js";
import { cleanupFiles } from "../middleware/upload.js";

const categoryCreateSchema = z.object({
  categoryname: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(120, "Category name is too long."),
  description: z
    .string()
    .trim()
    .min(10, "Provide a helpful description of at least 10 characters.")
    .max(600, "Description must be under 600 characters."),
  icon_name: z.string().trim().max(50).optional().default("Wrench"),
  is_featured: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) => v === true || v === "true"),
});

const categoryUpdateSchema = z.object({
  categoryname: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(120, "Category name is too long.")
    .optional(),
  description: z
    .string()
    .trim()
    .min(10, "Provide a helpful description of at least 10 characters.")
    .max(600, "Description must be under 600 characters.")
    .optional(),
  icon_name: z.string().trim().min(1).max(50).optional(),
  is_featured: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) =>
      v === undefined ? undefined : v === true || v === "true",
    ),
});

export const getCategory = async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const featured = req.query.featured === "true";
    const categories = await categoryService.getCategories({ q, featured });
    res.status(200).json(categories);
  } catch (err) {
    next(err);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const parsed = categoryCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      if (req.file) cleanupFiles([req.file]);
      return res.status(400).json({
        message:
          parsed.error.issues[0]?.message || "Invalid category details.",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const categoryData = {
      ...parsed.data,
      category_image: req.file
        ? storageService.getPublicUrl(req.file.filename)
        : null,
    };

    const newCategory = await categoryService.createCategory(categoryData);
    res.status(201).json(newCategory);
  } catch (err) {
    if (req.file) cleanupFiles([req.file]);
    next(err);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const { categoryid } = req.params;
    const parsed = categoryUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      if (req.file) cleanupFiles([req.file]);
      return res.status(400).json({
        message:
          parsed.error.issues[0]?.message || "Invalid category update.",
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const categoryData = { ...parsed.data };
    if (req.file) {
      categoryData.category_image = storageService.getPublicUrl(
        req.file.filename,
      );
    }

    const updated = await categoryService.updateCategory(
      categoryid,
      categoryData,
    );
    if (!updated) {
      if (req.file) cleanupFiles([req.file]);
      return res.status(404).json({ message: "Category not found." });
    }

    res.status(200).json(updated);
  } catch (err) {
    if (req.file) cleanupFiles([req.file]);
    next(err);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const deleted = await categoryService.deleteCategory(req.params.categoryid);
    if (!deleted) {
      return res.status(404).json({ message: "Category not found." });
    }
    res.status(200).json({ message: "Category deleted." });
  } catch (err) {
    next(err);
  }
};

export const searchCategory = async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const categories = await categoryService.getCategories({ q });
    res.status(200).json(categories);
  } catch (err) {
    next(err);
  }
};
