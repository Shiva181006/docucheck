const mongoose = require('mongoose');
const { z } = require('zod');
const { APPLICATION_TYPES, APPLICATION_STATUSES } = require('../models/Application');
const { DOCUMENT_TYPES } = require('../models/Document');

const objectIdSchema = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), 'Invalid resource identifier');

const idParamSchema = z.object({
  id: objectIdSchema,
});

const createApplicationSchema = z.object({
  type: z.enum(APPLICATION_TYPES, {
    errorMap: () => ({
      message: `Application type must be one of: ${APPLICATION_TYPES.join(', ')}`,
    }),
  }),
  title: z
    .string({ required_error: 'Application title is required' })
    .trim()
    .min(2, 'Title must be at least 2 characters')
    .max(120, 'Title cannot exceed 120 characters'),
});

const updateApplicationSchema = z
  .object({
    type: z
      .enum(APPLICATION_TYPES, {
        errorMap: () => ({
          message: `Application type must be one of: ${APPLICATION_TYPES.join(', ')}`,
        }),
      })
      .optional(),
    title: z
      .string()
      .trim()
      .min(2, 'Title must be at least 2 characters')
      .max(120, 'Title cannot exceed 120 characters')
      .optional(),
    status: z
      .enum(APPLICATION_STATUSES, {
        errorMap: () => ({
          message: `Status must be one of: ${APPLICATION_STATUSES.join(', ')}`,
        }),
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field (title, type, or status) must be provided',
  });

const uploadDocumentBodySchema = z.object({
  docType: z.enum(DOCUMENT_TYPES, {
    errorMap: () => ({
      message: `Document type must be one of: ${DOCUMENT_TYPES.join(', ')}`,
    }),
  }),
});

const specProfileQuerySchema = z.object({
  profile: z
    .enum(APPLICATION_TYPES, {
      errorMap: () => ({
        message: `Profile must be one of: ${APPLICATION_TYPES.join(', ')}`,
      }),
    })
    .optional(),
});

module.exports = {
  objectIdSchema,
  idParamSchema,
  createApplicationSchema,
  updateApplicationSchema,
  uploadDocumentBodySchema,
  specProfileQuerySchema,
};
