import { Request, Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

class UnsupportedMediaTypeError extends Error {
  statusCode = 415;
  code = 'UNSUPPORTED_MEDIA_TYPE';

  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedMediaTypeError';
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_EXTENSIONS[file.mimetype]) {
      cb(
        new UnsupportedMediaTypeError(
          'Formato de foto inválido. Use JPEG, PNG ou WebP.'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export function uploadAnimalPhoto(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  upload.single('photo')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }

    if (err instanceof MulterError && err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'A foto deve ter no máximo 2 MB',
        },
      });
      return;
    }

    if (err instanceof UnsupportedMediaTypeError) {
      res.status(415).json({
        error: {
          code: err.code,
          message: err.message,
        },
      });
      return;
    }

    next(err);
  });
}

export function savePhotoToDisk(
  file: Express.Multer.File,
  uploadsDir: string,
  publicPath = '/uploads'
): string {
  const ext = ALLOWED_MIME_EXTENSIONS[file.mimetype];
  if (!ext) {
    throw new UnsupportedMediaTypeError(
      'Formato de foto inválido. Use JPEG, PNG ou WebP.'
    );
  }

  fs.mkdirSync(uploadsDir, { recursive: true });
  const filename = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(uploadsDir, filename);
  fs.writeFileSync(fullPath, file.buffer);

  return `${publicPath}/${filename}`;
}

export function removePhotoFromDisk(
  photoPath: string | null | undefined,
  uploadsDir: string
): void {
  if (!photoPath) return;
  const filename = path.basename(photoPath);
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}
