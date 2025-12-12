import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import { z } from "zod";

const createModuleSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  icon: z.string().max(50).optional(),
  sortOrder: z.number().int().default(0),
});

// GET /api/modules - Get all modules with their fields
export async function GET(request: NextRequest) {
  try {
    const modules = await prisma.module.findMany({
      include: {
        fields: {
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: { sortOrder: "asc" },
    });

    return successResponse(modules);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/modules - Create a new module
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = createModuleSchema.parse(body);

    // Generate slug from name
    const slug = validatedData.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    // Check if slug already exists
    const existing = await prisma.module.findUnique({
      where: { slug },
    });

    if (existing) {
      throw new ApiError(409, "Module with this name already exists");
    }

    const module = await prisma.module.create({
      data: {
        name: validatedData.name,
        slug,
        description: validatedData.description,
        icon: validatedData.icon,
        sortOrder: validatedData.sortOrder,
      },
      include: {
        fields: true,
      },
    });

    return successResponse(module, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

