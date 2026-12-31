import nodemailer from "nodemailer";
import { env } from "../config/env.js";

export const sendPasswordResetEmail = async ({ to, resetUrl }) => {
  if (env.isTest) {
    return { delivered: false, previewUrl: resetUrl };
  }

  if (!env.smtp.user || !env.smtp.pass) {
    console.info(
      `[Email Preview] SMTP not configured. Password reset link for ${to}: ${resetUrl}`,
    );
    return { delivered: false, previewUrl: resetUrl };
  }

  const transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });

  await transporter.sendMail({
    to,
    from: env.smtp.from,
    subject: "Reset your MR TASKY password",
    html: `
      <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0F2942; padding: 24px;">
        <h2 style="margin-bottom: 12px;">Reset your password</h2>
        <p style="line-height: 1.6; color: #435970;">We received a request to reset the password for your MR TASKY account. This link expires in 1 hour.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="display: inline-block; padding: 12px 22px; background-color: #0D6EFD; color: #ffffff; text-decoration: none; border-radius: 10px; font-weight: 700;">Choose a new password</a>
        </p>
        <p style="font-size: 13px; color: #62778C;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { delivered: true };
};
