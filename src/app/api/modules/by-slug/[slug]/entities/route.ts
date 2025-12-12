import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import { dataService } from "@/lib/data-service";
import { z } from "zod";

const createEntitySchema = z.record(z.string(), z.any());

// GET /api/modules/by-slug/[slug]/entities - Get entities for a module
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    // First find module by slug to get its ID
    const module = await prisma.module.findUnique({
      where: { slug },
    });

    if (!module) {
      throw new ApiError(404, "Module not found");
    }

    const where = {
      moduleId: module.id,
      deletedAt: null,
    };

    const [entities, total] = await Promise.all([
      prisma.entity.findMany({
        where,
        include: {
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

    // Transform entities to include field values
    const transformedEntities = entities.map((entity) => {
      const result: Record<string, unknown> = {
        id: entity.id,
        status: entity.status,
        createdAt: entity.createdAt,
        updatedAt: entity.updatedAt,
        ...(entity.customData as Record<string, unknown>),
      };

      entity.entityValues.forEach((ev) => {
        const field = ev.field;
        let value: unknown = null;

        switch (field.fieldType) {
          case "media":
            value = ev.mediaUrl;
            break;
          case "number":
            value = ev.numberValue;
            break;
          case "date":
            value = ev.dateValue;
            break;
          default:
            value = ev.textValue;
        }

        result[field.slug] = value;
      });

      return result;
    });

    return successResponse({
      entities: transformedEntities,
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

// POST /api/modules/by-slug/[slug]/entities - Create a new entity
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await request.json();
    const validatedData = createEntitySchema.parse(body);

    const entity = await dataService.createRecord(slug, validatedData);

    return successResponse(entity, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

