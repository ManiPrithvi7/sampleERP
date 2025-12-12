import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import { z } from "zod";

const updateFieldSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: z.string().min(1).max(100).optional(),
  fieldType: z.enum(["text", "number", "date", "media", "select", "relation"]).optional(),
  dataType: z.string().max(50).optional(),
  isRequired: z.boolean().optional(),
  isUnique: z.boolean().optional(),
  defaultValue: z.string().optional(),
  validationRules: z.record(z.string(), z.any()).optional(),
  uiConfig: z.record(z.string(), z.any()).optional(),
  sortOrder: z.number().int().optional(),
});

// GET /api/fields/[id] - Get a single field
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const field = await prisma.field.findUnique({
      where: { id },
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

    if (!field) {
      throw new ApiError(404, "Field not found");
    }

    return successResponse(field);
  } catch (error) {
    return handleApiError(error);
  }
}

// PATCH /api/fields/[id] - Update a field
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateFieldSchema.parse(body);

    const field = await prisma.field.update({
      where: { id },
      data: {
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

    return successResponse(field);
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/fields/[id] - Delete a field
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const field = await prisma.field.findUnique({
      where: { id },
    });

    if (!field) {
      throw new ApiError(404, "Field not found");
    }

    await prisma.field.delete({
      where: { id },
    });

    return successResponse({ message: "Field deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}

