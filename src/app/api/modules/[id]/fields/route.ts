import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import { z } from "zod";

const createFieldSchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100),
  fieldType: z.enum(["text", "number", "date", "media", "select", "relation"]),
  dataType: z.string().max(50).optional(),
  isRequired: z.boolean().default(false),
  isUnique: z.boolean().default(false),
  defaultValue: z.string().optional(),
  validationRules: z.record(z.string(), z.any()).optional(),
  uiConfig: z.record(z.string(), z.any()).optional(),
  sortOrder: z.number().int().default(0),
});

// GET /api/modules/[id]/fields - Get all fields for a module
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const fields = await prisma.field.findMany({
      where: { moduleId: id },
      orderBy: { sortOrder: "asc" },
    });

    return successResponse(fields);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/modules/[id]/fields - Create a new field
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = createFieldSchema.parse(body);

    // Verify module exists
    const module = await prisma.module.findUnique({
      where: { id },
    });

    if (!module) {
      throw new ApiError(404, "Module not found");
    }

    // Check if slug already exists for this module
    const existing = await prisma.field.findUnique({
      where: {
        moduleId_slug: {
          moduleId: id,
          slug: validatedData.slug,
        },
      },
    });

    if (existing) {
      throw new ApiError(409, "Field with this slug already exists in this module");
    }

    const field = await prisma.field.create({
      data: {
        moduleId: id,
        name: validatedData.name,
        slug: validatedData.slug,
        fieldType: validatedData.fieldType,
        dataType: validatedData.dataType,
        isRequired: validatedData.isRequired,
        isUnique: validatedData.isUnique,
        defaultValue: validatedData.defaultValue,
        validationRules: validatedData.validationRules as any,
        uiConfig: validatedData.uiConfig as any,
        sortOrder: validatedData.sortOrder,
      },
    });

    return successResponse(field, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

