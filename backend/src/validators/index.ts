import { z } from 'zod';

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/; // HH:mm 24h

/** ISO weekday list like "1,2,3,4,5" (1=Mon .. 7=Sun), no duplicates. */
const workingDaysSchema = z
  .string()
  .regex(/^([1-7])(,[1-7])*$/, 'workingDays must be comma-separated ISO weekday numbers (1-7)')
  .refine((value) => {
    const parts = value.split(',');
    return new Set(parts).size === parts.length;
  }, 'workingDays must not contain duplicates');

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});

export const clientCreateSchema = z.object({
  name: z.string().trim().min(1, 'Client name is required').max(120),
  active: z.boolean().optional().default(true),
  dailyCap: z.number().int().min(0, 'Daily cap cannot be negative').default(0),
  timezone: z.string().trim().min(1, 'Timezone is required'),
  openTime: z.string().regex(TIME_REGEX, 'openTime must be in HH:mm format'),
  closeTime: z.string().regex(TIME_REGEX, 'closeTime must be in HH:mm format'),
  workingDays: workingDaysSchema,
});

// Every field optional for partial updates.
export const clientUpdateSchema = clientCreateSchema.partial();

export const formCreateSchema = z.object({
  name: z.string().trim().min(1, 'Form name is required').max(120),
});

export const distributionCreateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  clientIds: z.array(z.number().int().positive()).optional().default([]),
});

export const distributionClientSettingSchema = z.object({
  clientId: z.number().int().positive(),
  percentage: z.number().min(0).max(100),
  active: z.boolean().optional().default(true),
});

export const distributionUpdateSchema = z.object({
  clients: z.array(distributionClientSettingSchema),
});

export const leadSubmitSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(160),
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
});

export const manualAssignSchema = z.object({
  clientId: z.number().int().positive(),
});
