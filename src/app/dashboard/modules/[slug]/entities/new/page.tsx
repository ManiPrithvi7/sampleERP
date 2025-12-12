"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import FormRenderer from "@/components/DynamicForm/FormRenderer";

interface Field {
  id: string;
  name: string;
  slug: string;
  fieldType: string;
  isRequired: boolean;
  validationRules?: Record<string, unknown>;
  uiConfig?: Record<string, unknown>;
  defaultValue?: string | null;
}

export default function NewEntityPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchModuleFields();
  }, [slug]);

  const fetchModuleFields = async () => {
    try {
      // First get module to get its ID
      const moduleResponse = await fetch(`/api/modules?slug=${slug}`);
      if (!moduleResponse.ok) return;

      const moduleData = await moduleResponse.json();
      const module = moduleData.data.find((m: { slug: string }) => m.slug === slug);
      if (!module) return;

      // Then get fields
      const fieldsResponse = await fetch(`/api/modules/${module.id}/fields`);
      if (fieldsResponse.ok) {
        const fieldsData = await fieldsResponse.json();
        setFields(fieldsData.data || []);
      }
    } catch (error) {
      console.error("Error fetching fields:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (data: Record<string, unknown>) => {
    try {
      const response = await fetch(`/api/modules/by-slug/${slug}/entities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        router.push(`/dashboard/modules/${slug}/entities`);
      } else {
        const error = await response.json();
        alert(`Error: ${error.error || "Failed to create entity"}`);
      }
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto p-6">Loading...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Create New {slug}</h1>
      <FormRenderer
        moduleId={slug}
        fields={fields}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

