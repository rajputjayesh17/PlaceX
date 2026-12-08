import path from 'node:path';
import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../errors/AppError.js';

const PDF_MAGIC = Buffer.from('%PDF-');
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_RESUME_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype !== 'application/pdf' || ext !== '.pdf') {
      cb(AppError.badRequest('Only valid .pdf files are accepted for resumes.', undefined, 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

const certificateUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_RESUME_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const valid =
      (file.mimetype === 'application/pdf' && ext === '.pdf') ||
      (file.mimetype === 'image/png' && ext === '.png') ||
      (file.mimetype === 'image/jpeg' && (ext === '.jpg' || ext === '.jpeg'));

    if (!valid) {
      cb(
        AppError.badRequest(
          'Certificates must be PDF, PNG, or JPEG files.',
          undefined,
          'INVALID_CERTIFICATE_FILE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export function validatePdfFile(req: Request, _res: Response, next: NextFunction): void {
  if (!req.file) {
    next(AppError.badRequest('A PDF file field named "file" is required.', undefined, 'MISSING_FILE'));
    return;
  }
  if (req.file.size === 0) {
    next(AppError.badRequest('Uploaded PDF file cannot be empty.', undefined, 'EMPTY_FILE'));
    return;
  }
  const header = req.file.buffer.subarray(0, PDF_MAGIC.length);
  if (!header.equals(PDF_MAGIC)) {
    next(
      AppError.badRequest(
        'Uploaded file signature does not match a valid PDF document.',
        undefined,
        'INVALID_PDF_SIGNATURE'
      )
    );
    return;
  }
  next();
}

export function validateCertificateFile(req: Request, _res: Response, next: NextFunction): void {
  if (!req.file) {
    next(AppError.badRequest('A certificate file field named "file" is required.', undefined, 'MISSING_FILE'));
    return;
  }
  if (req.file.size === 0) {
    next(AppError.badRequest('Uploaded certificate file cannot be empty.', undefined, 'EMPTY_FILE'));
    return;
  }
  const buf = req.file.buffer;
  const isPdf = req.file.mimetype === 'application/pdf' && buf.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC);
  const isPng = req.file.mimetype === 'image/png' && buf.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC);
  const isJpg = req.file.mimetype === 'image/jpeg' && buf.subarray(0, JPEG_MAGIC.length).equals(JPEG_MAGIC);

  if (!isPdf && !isPng && !isJpg) {
    next(
      AppError.badRequest(
        'Certificate file header signature does not match PDF, PNG, or JPEG.',
        undefined,
        'INVALID_CERTIFICATE_SIGNATURE'
      )
    );
    return;
  }
  next();
}

export const resumeSingleUpload = upload.single('file');
export const certificateSingleUpload = certificateUpload.single('file');
