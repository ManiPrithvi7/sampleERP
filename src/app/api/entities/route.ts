import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import { z } from "zod";

const createEntitySchema = z.object({
  moduleId: z.string().uuid(),
  status: z.string().default("active"),
  customData: z.record(z.string(), z.any()).optional(),
});

// GET /api/entities - Get entities (with optional filtering)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const moduleId = searchParams.get("moduleId");
    const status = searchParams.get("status");
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    const where: any = {
      deletedAt: null, // Only get non-deleted entities
    };
    if (moduleId) where.moduleId = moduleId;
    if (status) where.status = status;

    const [entities, total] = await Promise.all([
      prisma.entity.findMany({
        where,
        include: {
          module: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          entityValues: {
            include: {
              field: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: limit,
        skip: offset,
      }),
      prisma.entity.count({ where } as any),
    ]);

    return successResponse({
      entities,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/entities - Create a new entity
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = createEntitySchema.parse(body);

    // Verify module exists
    const module = await prisma.module.findUnique({
      where: { id: validatedData.moduleId },
    });

    if (!module) {
      throw new ApiError(404, "Module not found");
    }

    const entity = await prisma.entity.create({
      data: {
        moduleId: validatedData.moduleId,
        status: validatedData.status,
        customData: validatedData.customData ? (validatedData.customData as any) : {},
      },
      include: {
        module: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    return successResponse(entity, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

