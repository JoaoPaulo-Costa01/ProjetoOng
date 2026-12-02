import { Router } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import {
  adoptAnimalSchema,
  createAnimalSchema,
  listAnimalsQuerySchema,
  reactivateAnimalSchema,
  updateAnimalSchema,
} from '../validators/animal';
import {
  removePhotoFromDisk,
  savePhotoToDisk,
  uploadAnimalPhoto,
} from '../middleware/upload';
import { getTodayDateString } from '../utils/date';

export function createAnimalsRouter(
  uploadsDir: string,
  uploadsPublicPath = '/uploads'
): Router {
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

  router.post('/:id/adopt', async (req, res, next) => {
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

      const parsed = adoptAnimalSchema.safeParse(req.body);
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

      const { adoptionDate, notes } = parsed.data;
      const result = await prisma.$transaction(async (tx) => {
        const update = await tx.animal.updateMany({
          where: {
            id,
            status: 'AVAILABLE',
            entryDate: { lte: adoptionDate },
          },
          data: {
            status: 'ADOPTED',
            adoptionDate,
          },
        });

        if (update.count === 0) {
          const current = await tx.animal.findUnique({
            where: { id },
            select: { status: true, entryDate: true },
          });
          if (!current) return { kind: 'notFound' as const };
          if (adoptionDate < current.entryDate) {
            return { kind: 'invalidDate' as const };
          }
          return { kind: 'invalidStatus' as const, status: current.status };
        }

        await tx.movement.create({
          data: {
            animalId: id,
            type: 'ADOPTION',
            fromStatus: 'AVAILABLE',
            toStatus: 'ADOPTED',
            date: adoptionDate,
            notes: notes ?? null,
            userId: req.user!.id,
          },
        });

        const animal = await tx.animal.findUniqueOrThrow({ where: { id } });
        return { kind: 'adopted' as const, animal };
      });

      if (result.kind === 'notFound') {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Animal não encontrado',
          },
        });
        return;
      }
      if (result.kind === 'invalidDate') {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'A data de adoção não pode ser anterior à data de entrada',
            details: [
              {
                field: 'adoptionDate',
                message: 'A data de adoção não pode ser anterior à data de entrada',
              },
            ],
          },
        });
        return;
      }
      if (result.kind === 'invalidStatus') {
        const labels: Record<string, string> = {
          AVAILABLE: 'Disponível',
          IN_TREATMENT: 'Em tratamento',
          ADOPTED: 'Adotado',
        };
        res.status(409).json({
          error: {
            code: 'INVALID_STATE',
            message: `Só animais disponíveis podem ser adotados. Este animal está: ${labels[result.status] ?? result.status}.`,
          },
        });
        return;
      }

      res.status(200).json({ animal: result.animal });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/reactivate', async (req, res, next) => {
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

      const parsed = reactivateAnimalSchema.safeParse(req.body);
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

      const result = await prisma.$transaction(async (tx) => {
        const update = await tx.animal.updateMany({
          where: { id, status: 'ADOPTED' },
          data: {
            status: 'AVAILABLE',
            adoptionDate: null,
          },
        });

        if (update.count === 0) {
          const current = await tx.animal.findUnique({
            where: { id },
            select: { id: true },
          });
          return current
            ? { kind: 'invalidStatus' as const }
            : { kind: 'notFound' as const };
        }

        await tx.movement.create({
          data: {
            animalId: id,
            type: 'RETURN',
            fromStatus: 'ADOPTED',
            toStatus: 'AVAILABLE',
            date: getTodayDateString(),
            notes: parsed.data.notes ?? null,
            userId: req.user!.id,
          },
        });

        const animal = await tx.animal.findUniqueOrThrow({ where: { id } });
        return { kind: 'reactivated' as const, animal };
      });

      if (result.kind === 'notFound') {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Animal não encontrado',
          },
        });
        return;
      }
      if (result.kind === 'invalidStatus') {
        res.status(409).json({
          error: {
            code: 'INVALID_STATE',
            message: 'Só animais adotados podem ser reativados.',
          },
        });
        return;
      }

      res.status(200).json({ animal: result.animal });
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
        savedPhotoPath = savePhotoToDisk(req.file, uploadsDir, uploadsPublicPath);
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

  router.patch('/:id', uploadAnimalPhoto, async (req, res, next) => {
    let savedPhotoPath: string | null = null;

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

      const parsed = updateAnimalSchema.safeParse(req.body);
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
      const existing = await prisma.animal.findUnique({ where: { id } });
      if (!existing) {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Animal não encontrado',
          },
        });
        return;
      }

      if (
        data.entryDate &&
        existing.adoptionDate &&
        data.entryDate > existing.adoptionDate
      ) {
        res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'A data de entrada não pode ser posterior à data de adoção',
            details: [
              {
                field: 'entryDate',
                message: 'A data de entrada não pode ser posterior à data de adoção',
              },
            ],
          },
        });
        return;
      }

      if (existing.status === 'ADOPTED' && data.status !== undefined) {
        res.status(409).json({
          error: {
            code: 'INVALID_STATE',
            message: 'Este animal foi adotado. Use Reativar.',
          },
        });
        return;
      }

      if (data.status === 'ADOPTED') {
        res.status(409).json({
          error: {
            code: 'INVALID_STATE',
            message: 'Para marcar como adotado, use a ação Marcar como adotado.',
          },
        });
        return;
      }

      const changedStatus =
        data.status !== undefined && data.status !== existing.status;
      const approxAgeMonths =
        data.ageYears !== undefined || data.ageMonths !== undefined
          ? (data.ageYears ?? Math.floor(existing.approxAgeMonths / 12)) * 12 +
            (data.ageMonths ?? existing.approxAgeMonths % 12)
          : undefined;

      if (req.file) {
        savedPhotoPath = savePhotoToDisk(req.file, uploadsDir, uploadsPublicPath);
      }

      const updateData: Prisma.AnimalUpdateInput = {};
      if (data.name !== undefined) updateData.name = data.name;
      if (data.species !== undefined) updateData.species = data.species;
      if (data.breed !== undefined) updateData.breed = data.breed;
      if (approxAgeMonths !== undefined) updateData.approxAgeMonths = approxAgeMonths;
      if (data.size !== undefined) updateData.size = data.size;
      if (data.sex !== undefined) updateData.sex = data.sex;
      if (data.entryDate !== undefined) updateData.entryDate = data.entryDate;
      if (data.notes !== undefined) updateData.notes = data.notes;
      if (data.status !== undefined) updateData.status = data.status;
      if (savedPhotoPath !== null) updateData.photoPath = savedPhotoPath;

      const animal = await prisma.$transaction(async (tx) => {
        const updated = await tx.animal.update({
          where: { id },
          data: updateData,
        });

        if (changedStatus) {
          await tx.movement.create({
            data: {
              animalId: id,
              type: 'STATUS_CHANGE',
              fromStatus: existing.status,
              toStatus: data.status!,
              date: getTodayDateString(),
              notes: data.statusNote ?? null,
              userId: req.user!.id,
            },
          });
        }

        return updated;
      });

      const previousPhotoPath = existing.photoPath;
      savedPhotoPath = null;
      if (previousPhotoPath && previousPhotoPath !== animal.photoPath) {
        removePhotoFromDisk(previousPhotoPath, uploadsDir);
      }

      res.status(200).json({ animal });
    } catch (err) {
      if (savedPhotoPath) {
        removePhotoFromDisk(savedPhotoPath, uploadsDir);
      }
      next(err);
    }
  });

  return router;
}
