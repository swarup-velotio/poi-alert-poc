import { z } from 'zod';

/**
 * Input validation schemas using Zod
 */

export const PersonIdentifierSchema = z.object({
  personId: z.string().optional(),
  linkedinUrl: z.string().url().optional(),
  email: z.string().email().optional()
}).refine(
  (data) => data.personId || data.linkedinUrl || data.email,
  {
    message: 'At least one identifier (personId, linkedinUrl, email) must be provided'
  }
);

export const POIConfigSchema = z.object({
  frequencyMinutes: z.number().positive().optional(),
  channels: z.array(z.string()).optional()
});

export const AddPOIRequestSchema = z.object({
  identifier: PersonIdentifierSchema,
  config: POIConfigSchema.optional()
});

export const UpdatePOIRequestSchema = z.object({
  frequencyMinutes: z.number().positive().optional(),
  channels: z.array(z.string()).optional()
}).refine(
  (data) => data.frequencyMinutes !== undefined || data.channels !== undefined,
  {
    message: 'At least one field (frequencyMinutes, channels) must be provided'
  }
);

