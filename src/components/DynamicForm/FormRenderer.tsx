"use client";

import React from "react";
import { useForm, Controller } from "react-hook-form";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { Upload, X } from "lucide-react";

interface FieldConfig {
  id: string;
  name: string;
  slug: string;
  fieldType: string;
  isRequired: boolean;
  validationRules?: Record<string, unknown>;
  uiConfig?: Record<string, unknown>;
  defaultValue?: string | null;
}

interface FormRendererProps {
  moduleId: string;
  fields: FieldConfig[];
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
  initialData?: Record<string, unknown>;
}

export default function FormRenderer({
  moduleId,
  fields,
  onSubmit,
  initialData,
}: FormRendererProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    watch,
  } = useForm({
    defaultValues: initialData || {},
  });

  const [uploadingFiles, setUploadingFiles] = React.useState<
    Record<string, boolean>
  >({});
  const [uploadedFiles, setUploadedFiles] = React.useState<
    Record<string, string[]>
  >({});

  const handleFileUpload = async (
    fieldSlug: string,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;

    setUploadingFiles((prev) => ({ ...prev, [fieldSlug]: true }));

    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append("files", file);
      });

      const response = await fetch(`/api/upload?moduleId=${moduleId}&fieldSlug=${fieldSlug}`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        setUploadedFiles((prev) => ({
          ...prev,
          [fieldSlug]: data.data.urls || [],
        }));
      }
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploadingFiles((prev) => ({ ...prev, [fieldSlug]: false }));
    }
  };

  const renderField = (field: FieldConfig) => {
    const commonProps = {
      ...register(field.slug, {
        required: field.isRequired ? `${field.name} is required` : false,
      }),
      className:
        "w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent",
      placeholder: `Enter ${field.name.toLowerCase()}...`,
    };

    switch (field.fieldType) {
      case "text":
        return <input type="text" {...commonProps} />;

      case "number":
        return <input type="number" {...commonProps} />;

      case "date":
        return (
          <Controller
            name={field.slug}
            control={control}
            rules={{ required: field.isRequired }}
            render={({ field: controllerField }) => (
              <DatePicker
                selected={controllerField.value ? new Date(controllerField.value as string) : null}
                onChange={(date) => controllerField.onChange(date)}
                className="w-full p-3 border rounded-lg"
                dateFormat="yyyy-MM-dd"
              />
            )}
          />
        );

      case "media":
        return (
          <div>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <input
                type="file"
                accept="video/*,image/*"
                multiple
                className="hidden"
                id={`file-${field.slug}`}
                onChange={(e) => handleFileUpload(field.slug, e.target.files)}
                disabled={uploadingFiles[field.slug]}
              />
              <label
                htmlFor={`file-${field.slug}`}
                className="cursor-pointer flex flex-col items-center gap-2"
              >
                <Upload size={24} className="text-gray-400" />
                <span className="text-sm text-gray-600">
                  {uploadingFiles[field.slug]
                    ? "Uploading..."
                    : "Click to upload images or videos"}
                </span>
                <span className="text-xs text-gray-500">Max 100MB per file</span>
              </label>
            </div>
            {uploadedFiles[field.slug] && uploadedFiles[field.slug].length > 0 && (
              <div className="mt-4 grid grid-cols-4 gap-2">
                {uploadedFiles[field.slug].map((url, idx) => (
                  <div key={idx} className="relative">
                    <img
                      src={url}
                      alt={`Upload ${idx + 1}`}
                      className="w-full h-24 object-cover rounded"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedFiles((prev) => ({
                          ...prev,
                          [field.slug]: prev[field.slug].filter((_, i) => i !== idx),
                        }));
                      }}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <input
              type="hidden"
              {...register(field.slug)}
              value={JSON.stringify(uploadedFiles[field.slug] || [])}
            />
          </div>
        );

      case "select":
        // For MVP, simple text input for select options
        // In production, this would read from validationRules.options
        return <input type="text" {...commonProps} />;

      case "relation":
        // For MVP, simple text input for relation ID
        // In production, this would be a searchable dropdown
        return (
          <input
            type="text"
            {...commonProps}
            placeholder="Enter related entity ID..."
          />
        );

      default:
        return <input type="text" {...commonProps} />;
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {fields.map((field) => (
        <div key={field.id} className="space-y-2">
          <label className="block font-medium">
            {field.name}
            {field.isRequired && <span className="text-red-500 ml-1">*</span>}
          </label>

          {renderField(field)}

          {errors[field.slug] && (
            <p className="text-red-500 text-sm">
              {errors[field.slug]?.message as string}
            </p>
          )}
        </div>
      ))}

      <button
        type="submit"
        className="w-full py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600"
      >
        Save
      </button>
    </form>
  );
}

