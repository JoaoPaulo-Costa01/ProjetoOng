import { Router } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import {
  createAnimalSchema,
  listAnimalsQuerySchema,
} from '../validators/animal';
import {
  removePhotoFromDisk,
  savePhotoToDisk,
  uploadAnimalPhoto,
} from '../middleware/upload';

export function createAnimalsRouter(uploadsDir: string): Router {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const parsed = listAnimalsQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.issues[0]?.message ?? 'Parâmetros inválidos',
            details: parsed.error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message,
            })),
          },
        });
        return;
      }

      const { status, species, q, page, pageSize } = parsed.data;
      const where: Prisma.AnimalWhereInput = {};

      if (status) {
        where.status = status;
      }
      if (species) {
        where.species = species;
      }
      if (q) {
        where.OR = [
          { name: { contains: q } },
          { breed: { contains: q } },
        ];
      }

      const skip = (page - 1) * pageSize;

      const [items, total] = await Promise.all([
        prisma.animal.findMany({
          where,
          orderBy: [{ entryDate: 'desc' }, { id: 'desc' }],
          skip,
          take: pageSize,
        }),
        prisma.animal.count({ where }),
      ]);

      const totalPages = Math.ceil(total / pageSize);

      res.status(200).json({
        items,
        page,
        pageSize,
        total,
        totalPages,
      });
    } catch (err) {
      next(err);
    }
  });

  // Declarado antes de /:id para evitar que "summary" seja interpretado como :id
  router.get('/summary', async (_req, res, next) => {
    try {
      const grouped = await prisma.animal.groupBy({
        by: ['status'],
        _count: { _all: true },
      });

      const counts: Record<string, number> = {
        AVAILABLE: 0,
        IN_TREATMENT: 0,
        ADOPTED: 0,
      };

      for (const row of grouped) {
        counts[row.status] = row._count._all;
      }

      const available = counts.AVAILABLE;
      const inTreatment = counts.IN_TREATMENT;
      const adopted = counts.ADOPTED;
      const inShelter = available + inTreatment;
      const total = inShelter + adopted;

      res.status(200).json({
        total,
        available,
        inTreatment,
        adopted,
        inShelter,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Animal não encontrado',
          },
        });
        return;
      }

      const animal = await prisma.animal.findUnique({
        where: { id },
        include: {
          movements: {
            orderBy: [{ date: 'desc' }, { id: 'desc' }],
            include: {
              user: {
                select: { name: true },
              },
            },
          },
        },
      });

      if (!animal) {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Animal não encontrado',
          },
        });
        return;
      }

      const { movements: rawMovements, ...animalData } = animal;
      const movements = rawMovements.map((m) => ({
        id: m.id,
        type: m.type,
        fromStatus: m.fromStatus,
        toStatus: m.toStatus,
        date: m.date,
        notes: m.notes,
        userName: m.user.name,
      }));

      res.status(200).json({
        animal: animalData,
        movements,
      });
    } catch (err) {
      next(err);
    }
  });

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
