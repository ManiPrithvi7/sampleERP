import prisma from "./prisma";
import { ApiError } from "./api-utils";
import { workflowService } from "./workflow-service";

export class DataService {
  async createRecord(
    moduleSlug: string,
    data: Record<string, unknown>,
    userId?: string
  ) {
    // Get module
    const module = await prisma.module.findUnique({
      where: { slug: moduleSlug },
      include: { fields: true },
    });

    if (!module) {
      throw new ApiError(404, "Module not found");
    }

    // Validate data against field definitions
    const validationErrors: string[] = [];
    const simpleFields: Record<string, unknown> = {};
    const complexFields: Array<{
      fieldId: string;
      value: unknown;
      fieldType: string;
    }> = [];

    for (const field of module.fields) {
      const value = data[field.slug];

      // Check required fields
      if (field.isRequired && (value === undefined || value === null || value === "")) {
        validationErrors.push(`${field.name} is required`);
        continue;
      }

      if (value === undefined || value === null) continue;

      // Separate simple and complex fields
      if (["text", "number"].includes(field.fieldType)) {
        simpleFields[field.slug] = value;
      } else {
        complexFields.push({
          fieldId: field.id,
          value,
          fieldType: field.fieldType,
        });
      }
    }

    if (validationErrors.length > 0) {
      throw new ApiError(400, `Validation failed: ${validationErrors.join(", ")}`);
    }

    // Create entity
    const entity = await prisma.entity.create({
      data: {
        moduleId: module.id,
        createdBy: userId,
        customData: simpleFields as any,
      },
    });

    // Process complex fields
    for (const { fieldId, value, fieldType } of complexFields) {
      switch (fieldType) {
        case "date":
          await prisma.entityValue.create({
            data: {
              entityId: entity.id,
              fieldId,
              dateValue: new Date(value as string),
            },
          });
          break;

        case "number":
          await prisma.entityValue.create({
            data: {
              entityId: entity.id,
              fieldId,
              numberValue: parseFloat(value as string),
            },
          });
          break;

        case "media":
          // Value should be JSON array of URLs
          const mediaUrls = typeof value === "string" ? JSON.parse(value) : value;
          if (Array.isArray(mediaUrls)) {
            for (const url of mediaUrls) {
              await prisma.entityValue.create({
                data: {
                  entityId: entity.id,
                  fieldId,
                  mediaUrl: url as string,
                },
              });
            }
          }
          break;

        case "relation":
          await prisma.entityValue.create({
            data: {
              entityId: entity.id,
              fieldId,
              textValue: value as string, // Store related entity ID
            },
          });
          break;

        default:
          await prisma.entityValue.create({
            data: {
              entityId: entity.id,
              fieldId,
              textValue: value as string,
            },
          });
      }
    }

    // Trigger workflows
    await workflowService.triggerWorkflows("create", module.id, entity.id, data);

    // Return full record
    return this.getFullRecord(entity.id);
  }

  async getFullRecord(entityId: string) {
    const entity = await prisma.entity.findUnique({
      where: { id: entityId },
      include: {
        module: {
          include: {
            fields: true,
          },
        },
        entityValues: {
          include: {
            field: true,
          },
        },
      },
    });

    if (!entity) {
      throw new ApiError(404, "Entity not found");
    }

    // Combine custom_data with entity values
    const result: Record<string, unknown> = {
      id: entity.id,
      moduleId: entity.moduleId,
      status: entity.status,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      ...(entity.customData as Record<string, unknown>),
    };

    // Add entity values
    for (const ev of entity.entityValues) {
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
    }

    return result;
  }

  async updateRecord(
    entityId: string,
    data: Record<string, unknown>,
    userId?: string
  ) {
    const entity = await prisma.entity.findUnique({
      where: { id: entityId },
      include: {
        module: {
          include: {
            fields: true,
          },
        },
      },
    });

    if (!entity) {
      throw new ApiError(404, "Entity not found");
    }

    // Similar logic to createRecord but update instead
    // For MVP, we'll do a simple update
    const simpleFields: Record<string, unknown> = {};

    for (const field of entity.module.fields) {
      const value = data[field.slug];
      if (value !== undefined && ["text", "number"].includes(field.fieldType)) {
        simpleFields[field.slug] = value;
      }
    }

    await prisma.entity.update({
      where: { id: entityId },
      data: {
        customData: simpleFields as any,
      },
    });

    return this.getFullRecord(entityId);
  }
}

export const dataService = new DataService();

