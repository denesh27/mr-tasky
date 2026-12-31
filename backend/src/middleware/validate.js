export const validate =
  (schema, target = "body") =>
  (req, res, next) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) {
      const flat = parsed.error.flatten();
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        message: firstIssue?.message || "Please check your input and try again.",
        errors: flat.fieldErrors,
      });
    }
    req[target] = parsed.data;
    return next();
  };
