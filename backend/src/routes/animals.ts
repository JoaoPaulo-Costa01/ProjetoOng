import { Router } from 'express';
import prisma from '../config/database';
import { createAnimalSchema } from '../validators/animal';
import {
  removePhotoFromDisk,
  savePhotoToDisk,
  uploadAnimalPhoto,
} from '../middleware/upload';

export function createAnimalsRouter(uploadsDir: string): Router {
  const router = Router();

  router.post('/', uploadAnimalPhoto, async (req, res, next) => {
    let savedPhotoPath: string | null = null;

    try {
      const parsed = createAnimalSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message ?? 'Dados inválidos',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message,
            })),
          },
        });
        return;
      }

      const data = parsed.data;
      const approxAgeMonths = (data.ageYears ?? 0) * 12 + (data.ageMonths ?? 0);

      if (req.file) {
        savedPhotoPath = savePhotoToDisk(req.file, uploadsDir);
      }

      const userId = req.user!.id;

      const animal = await prisma.$transaction(async (tx) => {
        const created = await tx.animal.create({
          data: {
            name: data.name,
            species: data.species,
            breed: data.breed ?? null,
            approxAgeMonths,
            size: data.size,
            sex: data.sex,
            photoPath: savedPhotoPath,
            entryDate: data.entryDate,
            status: 'AVAILABLE',
            notes: data.notes ?? null,
            createdById: userId,
          },
        });

        await tx.movement.create({
          data: {
            animalId: created.id,
            type: 'ENTRY',
            toStatus: 'AVAILABLE',
            date: data.entryDate,
            userId,
          },
        });

        return created;
      });

      res.status(201).json({ animal });
    } catch (err) {
      if (savedPhotoPath) {
        removePhotoFromDisk(savedPhotoPath, uploadsDir);
      }
      next(err);
    }
  });

  return router;
}
