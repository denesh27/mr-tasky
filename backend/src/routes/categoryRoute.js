import express from "express";
import { protect, authorize } from "../middleware/auth.js";
import { upload, validateUploadedImages } from "../middleware/upload.js";
import * as categoryController from "../controllers/categoryController.js";

const router = express.Router();

router.get("/", categoryController.getCategory);
router.get("/search", categoryController.searchCategory);

router.post(
  "/",
  protect,
  authorize("admin"),
  upload.single("category_image"),
  validateUploadedImages,
  categoryController.createCategory,
);

router.put(
  "/:categoryid",
  protect,
  authorize("admin"),
  upload.single("category_image"),
  validateUploadedImages,
  categoryController.updateCategory,
);

router.delete(
  "/:categoryid",
  protect,
  authorize("admin"),
  categoryController.deleteCategory,
);

export default router;
