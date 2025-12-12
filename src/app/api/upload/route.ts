import { NextRequest } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import { handleApiError, successResponse, ApiError } from "@/lib/api-utils";
import prisma from "@/lib/prisma";
import { v4 as uuidv4 } from "uuid";

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const UPLOAD_DIR = join(process.cwd(), "public", "uploads");

// Ensure upload directory exists
async function ensureUploadDir() {
  if (!existsSync(UPLOAD_DIR)) {
    await mkdir(UPLOAD_DIR, { recursive: true });
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureUploadDir();

    const formData = await request.formData();
    const files = formData.getAll("files") as File[];
    const searchParams = request.nextUrl.searchParams;
    const moduleId = searchParams.get("moduleId");
    const fieldSlug = searchParams.get("fieldSlug");

    if (!files || files.length === 0) {
      throw new ApiError(400, "No files provided");
    }

    const uploadedUrls: string[] = [];

    for (const file of files) {
      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        throw new ApiError(400, `File ${file.name} exceeds 100MB limit`);
      }

      // Validate file type
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "video/mp4",
        "video/mov",
        "video/avi",
        "video/webm",
      ];

      if (!allowedTypes.includes(file.type)) {
        throw new ApiError(400, `File type ${file.type} not allowed`);
      }

      // Generate unique filename
      const uniqueId = uuidv4();
      const extension = file.name.split(".").pop();
      const filename = `${uniqueId}.${extension}`;
      const subDir = moduleId ? `${moduleId}/${fieldSlug || "general"}` : "temp";
      const fileDir = join(UPLOAD_DIR, subDir);
      
      if (!existsSync(fileDir)) {
        await mkdir(fileDir, { recursive: true });
      }

      const filePath = join(fileDir, filename);

      // Save file
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      await writeFile(filePath, buffer);

      // Generate URL
      const url = `/uploads/${subDir}/${filename}`;
      uploadedUrls.push(url);

      // Save file record to database if moduleId and fieldSlug provided
      if (moduleId && fieldSlug) {
        const field = await prisma.field.findFirst({
          where: {
            moduleId,
            slug: fieldSlug,
          },
        });

        if (field) {
          await prisma.file.create({
            data: {
              filename,
              originalName: file.name,
              mimeType: file.type,
              sizeBytes: BigInt(file.size),
              storagePath: filePath,
              fieldId: field.id,
            },
          });
        }
      }
    }

    return successResponse({ urls: uploadedUrls });
  } catch (error) {
    return handleApiError(error);
  }
}

