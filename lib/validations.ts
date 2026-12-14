import { z } from 'zod';

// [SECURITY — M5] Password: minimum 12 characters, max 128 (prevent bcrypt DoS),
// with uppercase, lowercase, and digit/symbol complexity.
export const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters long')
  .max(128, 'Password must be at most 128 characters long')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter')
  .regex(/[0-9!@#$%^&*(),.?":{}|<>]/, 'Password must include a number or symbol');

export const registerSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(254),
  password: passwordSchema,
  name: z.string().trim().min(1).max(100).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(254),
  password: z.string().min(1).max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(128),
  newPassword: passwordSchema,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').max(100).optional(),
  image: z
    .string()
    .max(3_000_000, 'Image payload too large')
    .refine(
      (val) =>
        /^https:\/\/.+/i.test(val) ||
        /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(val),
      'Image must be an HTTPS URL or a PNG/JPEG/WebP base64 data URI'
    )
    .nullable()
    .optional(),
});

export const createApiKeySchema = z.object({
  name: z.string().trim().min(1, 'Key name is required').max(50, 'Key name is too long'),
});
