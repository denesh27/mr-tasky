import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { query } from "../db/pool.js";

const loadUserById = async (userId) => {
  const result = await query(
    `SELECT
       u.id, u.name, u.email, u.role, u.verification_status,
       u.phone_number, u.avatar_url, u.created_at,
       p.profile_id, p.profile_image
     FROM users u
     LEFT JOIN provider_profiles p ON p.user_id = u.id
     WHERE u.id = $1`,
    [userId],
  );
  return result.rows[0] || null;
};

export const generateToken = (id, role, expiresIn = "1d") =>
  jwt.sign({ id, role }, env.jwtSecret, { expiresIn });

export const getAuthCookieOptions = (rememberMe = false) => {
  const options = {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: "/",
  };
  if (rememberMe) {
    options.maxAge = 30 * 24 * 60 * 60 * 1000;
  }
  return options;
};

export const setAuthCookie = (res, user, rememberMe = false) => {
  const token = generateToken(user.id, user.role, rememberMe ? "30d" : "1d");
  res.cookie("token", token, getAuthCookieOptions(rememberMe));
};

export const clearAuthCookie = (res) => {
  res.cookie("token", "", {
    ...getAuthCookieOptions(false),
    maxAge: 0,
  });
};

export const protect = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token) {
      return res.status(401).json({ message: "Authentication required." });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await loadUserById(decoded.id);

    if (!user) {
      return res
        .status(401)
        .json({ message: "Session is invalid. Please sign in again." });
    }

    req.user = user;
    next();
  } catch {
    return res
      .status(401)
      .json({ message: "Session expired or invalid. Please sign in again." });
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token) {
      req.user = null;
      return next();
    }
    const decoded = jwt.verify(token, env.jwtSecret);
    req.user = await loadUserById(decoded.id);
  } catch {
    req.user = null;
  }
  next();
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required." });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "You do not have permission to access this resource.",
      });
    }
    next();
  };
};
