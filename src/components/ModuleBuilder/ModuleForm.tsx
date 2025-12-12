"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { useRouter } from "next/navigation";

interface FieldFormData {
  id?: string;
  name: string;
  slug: string;
  fieldType: "text" | "number" | "date" | "media" | "select" | "relation";
  isRequired: boolean;
  defaultValue?: string;
  sortOrder: number;
}

interface ModuleFormData {
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
}

const fieldTypes = [
  { value: "text", label: "Text", icon: "📝" },
  { value: "number", label: "Number", icon: "🔢" },
  { value: "date", label: "Date", icon: "📅" },
  { value: "media", label: "Media/Video", icon: "🎬" },
  { value: "select", label: "Dropdown", icon: "📋" },
  { value: "relation", label: "Relation", icon: "🔗" },
];

export default function ModuleForm() {
  const router = useRouter();
  const { register, handleSubmit, formState: { errors } } = useForm<ModuleFormData>();
  const [fields, setFields] = useState<FieldFormData[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addField = () => {
    setFields([
      ...fields,
      {
        name: "",
        slug: "",
        fieldType: "text",
        isRequired: false,
        sortOrder: fields.length,
      },
    ]);
  };

  const updateField = (index: number, updates: Partial<FieldFormData>) => {
    const newFields = [...fields];
    newFields[index] = { ...newFields[index], ...updates };

    // Auto-generate slug from name
    if (updates.name && !updates.slug) {
      newFields[index].slug = updates.name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "_");
    }

    setFields(newFields);
  };

  const removeField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: ModuleFormData) => {
    setIsSubmitting(true);
    try {
      // Create module
      const moduleResponse = await fetch("/api/modules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          description: data.description,
          icon: data.icon,
          sortOrder: data.sortOrder,
        }),
      });

      if (!moduleResponse.ok) {
        const error = await moduleResponse.json();
        throw new Error(error.error || "Failed to create module");
      }

      const moduleData = await moduleResponse.json();

      // Create fields
      if (fields.length > 0) {
        const fieldPromises = fields.map((field, index) =>
          fetch(`/api/modules/${moduleData.data.id}/fields`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: field.name,
              slug: field.slug,
              fieldType: field.fieldType,
              isRequired: field.isRequired,
              defaultValue: field.defaultValue,
              sortOrder: index,
            }),
          })
        );

        await Promise.all(fieldPromises);
      }

      alert("Module created successfully!");
      router.push("/dashboard/modules");
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Create New Module</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Module Details */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Module Details</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Module Name</label>
              <input
                {...register("name", { required: true })}
                className="w-full p-2 border rounded"
                placeholder="e.g., Inventory"
              />
              {errors.name && <span className="text-red-500 text-sm">Required</span>}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Icon</label>
              <input
                {...register("icon")}
                className="w-full p-2 border rounded"
                placeholder="📦"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              {...register("description")}
              className="w-full p-2 border rounded"
              rows={2}
            />
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium mb-1">Sort Order</label>
            <input
              type="number"
              {...register("sortOrder", { valueAsNumber: true })}
              className="w-full p-2 border rounded"
              defaultValue={0}
            />
          </div>
        </div>

        {/* Fields Section */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Fields</h2>
            <button
              type="button"
              onClick={addField}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-2"
            >
              <Plus size={16} />
              Add Field
            </button>
          </div>

          {fields.map((field, index) => (
            <div key={index} className="border p-4 rounded mb-3">
              <div className="grid grid-cols-3 gap-4 mb-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Field Name</label>
                  <input
                    value={field.name}
                    onChange={(e) => updateField(index, { name: e.target.value })}
                    className="w-full p-2 border rounded"
                    placeholder="e.g., Product Video"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Field Type</label>
                  <select
                    value={field.fieldType}
                    onChange={(e) =>
                      updateField(index, {
                        fieldType: e.target.value as FieldFormData["fieldType"],
                      })
                    }
                    className="w-full p-2 border rounded"
                  >
                    {fieldTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Technical Name</label>
                  <input
                    value={field.slug}
                    onChange={(e) => updateField(index, { slug: e.target.value })}
                    className="w-full p-2 border rounded"
                    placeholder="product_video"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={field.isRequired}
                    onChange={(e) =>
                      updateField(index, { isRequired: e.target.checked })
                    }
                    className="mr-2"
                  />
                  Required Field
                </label>

                <button
                  type="button"
                  onClick={() => removeField(index)}
                  className="px-3 py-1 text-red-500 hover:text-red-700 flex items-center gap-1"
                >
                  <Trash2 size={16} />
                  Remove
                </button>
              </div>

              {/* Media-specific options */}
              {field.fieldType === "media" && (
                <div className="mt-3 p-3 bg-gray-50 rounded">
                  <label className="block text-sm font-medium mb-2">Media Settings</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input type="checkbox" className="mr-2" />
                      Generate thumbnails for videos
                    </label>
                    <label className="flex items-center">
                      <input type="checkbox" className="mr-2" />
                      Limit to video files only
                    </label>
                  </div>
                </div>
              )}
            </div>
          ))}

          {fields.length === 0 && (
            <p className="text-gray-500 text-center py-8">
              No fields added yet. Click "Add Field" to get started.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 bg-green-500 text-white font-semibold rounded hover:bg-green-600 disabled:opacity-50"
        >
          {isSubmitting ? "Creating..." : "Create Module"}
        </button>
      </form>
    </div>
  );
}

