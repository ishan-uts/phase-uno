import { z } from 'zod';

export const UploadBodySchema = z.object({
  userId: z.string().min(1),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});

export const StatusParamSchema = z.object({
  id: z.string().min(1),
});

export const ModerationBodySchema = z.object({
  action: z.enum(['approved', 'rejected']),
  reason: z.string().optional(),
});

export type UploadBody = z.infer<typeof UploadBodySchema>;
export type StatusParam = z.infer<typeof StatusParamSchema>;
export type ModerationBody = z.infer<typeof ModerationBodySchema>;
