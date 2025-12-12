"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Play, Pause } from "lucide-react";
import Link from "next/link";

interface Workflow {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  triggerModule: {
    name: string;
    slug: string;
  } | null;
  triggerEvent: string | null;
}

export default function WorkflowsPage() {
  const router = useRouter();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWorkflows();
  }, []);

  const fetchWorkflows = async () => {
    try {
      const response = await fetch("/api/workflows");
      if (response.ok) {
        const data = await response.json();
        setWorkflows(data.data || []);
      }
    } catch (error) {
      console.error("Error fetching workflows:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="text-center py-12">Loading workflows...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Workflows</h1>
        <Link
          href="/dashboard/workflows/new"
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-2"
        >
          <Plus size={16} />
          Create Workflow
        </Link>
      </div>

      {workflows.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No workflows created yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workflows.map((workflow) => (
            <div
              key={workflow.id}
              className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold">{workflow.name}</h3>
                  {workflow.description && (
                    <p className="text-sm text-gray-600 mt-1">{workflow.description}</p>
                  )}
                </div>
                <span
                  className={`px-2 py-1 rounded text-xs ${
                    workflow.isActive
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {workflow.isActive ? "Active" : "Inactive"}
                </span>
              </div>

              {workflow.triggerModule && (
                <div className="text-sm text-gray-500 mb-2">
                  Triggers on: {workflow.triggerModule.name} - {workflow.triggerEvent}
                </div>
              )}

              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => router.push(`/dashboard/workflows/${workflow.id}/edit`)}
                  className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                >
                  Edit
                </button>
                <button
                  className="px-3 py-2 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                  title={workflow.isActive ? "Pause" : "Activate"}
                >
                  {workflow.isActive ? <Pause size={16} /> : <Play size={16} />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

