import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

export function validate(schema, source) {
  return (req, res, next) => {
    const input = source === 'params' ? req.params : source === 'query' ? req.query : req.body;
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }));
      throw new AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', details);
    }
    req.validated[source] = parsed.data;
    next();
  };
}
