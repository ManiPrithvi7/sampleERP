import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import { dataService } from "@/lib/data-service";
import { z } from "zod";

const updateEntitySchema = z.record(z.string(), z.any());

// GET /api/entities/[id] - Get a single entity
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const entity = await dataService.getFullRecord(id);
    return successResponse(entity);
  } catch (error) {
    return handleApiError(error);
  }
}

// PATCH /api/entities/[id] - Update an entity
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateEntitySchema.parse(body);

    const entity = await dataService.updateRecord(id, validatedData);
    return successResponse(entity);
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/entities/[id] - Delete an entity (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const entity = await prisma.entity.findUnique({
      where: { id },
    });

    if (!entity) {
      throw new ApiError(404, "Entity not found");
    }

    // Soft delete
    await prisma.entity.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });

    return successResponse({ message: "Entity deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}

