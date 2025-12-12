import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import { z } from "zod";

const updateModuleSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  icon: z.string().max(50).optional(),
  sortOrder: z.number().int().optional(),
});

// GET /api/modules/[id] - Get a single module with fields
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const module = await prisma.module.findUnique({
      where: { id },
      include: {
        fields: {
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    if (!module) {
      throw new ApiError(404, "Module not found");
    }

    return successResponse(module);
  } catch (error) {
    return handleApiError(error);
  }
}

// PATCH /api/modules/[id] - Update a module
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateModuleSchema.parse(body);

    const module = await prisma.module.update({
      where: { id },
      data: validatedData,
      include: {
        fields: {
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    return successResponse(module);
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/modules/[id] - Delete a module
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if module exists
    const module = await prisma.module.findUnique({
      where: { id },
    });

    if (!module) {
      throw new ApiError(404, "Module not found");
    }

    // Delete module (cascade will delete fields and entities)
    await prisma.module.delete({
      where: { id },
    });

    return successResponse({ message: "Module deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}

