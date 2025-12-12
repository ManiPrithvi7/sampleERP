import { NextRequest } from "next/server";
import prisma from "@/lib/prisma";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import { z } from "zod";

const createWorkflowSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  triggerModuleId: z.string().uuid().optional(),
  triggerEvent: z.enum(["create", "update", "delete", "status_change"]).optional(),
  triggerCondition: z.record(z.string(), z.any()).optional(),
  isActive: z.boolean().default(true),
  config: z.record(z.string(), z.any()),
});

// GET /api/workflows - Get all workflows
export async function GET(request: NextRequest) {
  try {
    const workflows = await prisma.workflow.findMany({
      include: {
        triggerModule: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return successResponse(workflows);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/workflows - Create a new workflow
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = createWorkflowSchema.parse(body);

    // Verify trigger module exists if provided
    if (validatedData.triggerModuleId) {
      const module = await prisma.module.findUnique({
        where: { id: validatedData.triggerModuleId },
      });

      if (!module) {
        throw new ApiError(404, "Trigger module not found");
      }
    }

    const workflow = await prisma.workflow.create({
      data: {
        name: validatedData.name,
        description: validatedData.description,
        triggerModuleId: validatedData.triggerModuleId,
        triggerEvent: validatedData.triggerEvent,
        triggerCondition: validatedData.triggerCondition ? (validatedData.triggerCondition as any) : null,
        isActive: validatedData.isActive,
        config: validatedData.config as any,
      },
      include: {
        triggerModule: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    return successResponse(workflow, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

