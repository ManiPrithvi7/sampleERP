"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

interface Module {
  id: string;
  name: string;
  slug: string;
}

export default function NewWorkflowPage() {
  const router = useRouter();
  const [modules, setModules] = useState<Module[]>([]);
  const [workflowName, setWorkflowName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedModule, setSelectedModule] = useState("");
  const [triggerEvent, setTriggerEvent] = useState("create");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchModules();
  }, []);

  const fetchModules = async () => {
    try {
      const response = await fetch("/api/modules");
      if (response.ok) {
        const data = await response.json();
        setModules(data.data || []);
      }
    } catch (error) {
      console.error("Error fetching modules:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: workflowName,
          description,
          triggerModuleId: selectedModule || null,
          triggerEvent: selectedModule ? triggerEvent : null,
          isActive: true,
          config: {
            nodes: [],
            edges: [],
          },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/dashboard/workflows/${data.data.id}/edit`);
      } else {
        const error = await response.json();
        alert(`Error: ${error.error || "Failed to create workflow"}`);
      }
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Create New Workflow</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4">Workflow Details</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Workflow Name</label>
              <input
                type="text"
                value={workflowName}
                onChange={(e) => setWorkflowName(e.target.value)}
                className="w-full p-2 border rounded"
                placeholder="e.g., Order Processing"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-2 border rounded"
                rows={3}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Trigger Module</label>
              <select
                value={selectedModule}
                onChange={(e) => setSelectedModule(e.target.value)}
                className="w-full p-2 border rounded"
              >
                <option value="">Select a module...</option>
                {modules.map((module) => (
                  <option key={module.id} value={module.id}>
                    {module.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedModule && (
              <div>
                <label className="block text-sm font-medium mb-1">Trigger Event</label>
                <select
                  value={triggerEvent}
                  onChange={(e) => setTriggerEvent(e.target.value)}
                  className="w-full p-2 border rounded"
                >
                  <option value="create">On Create</option>
                  <option value="update">On Update</option>
                  <option value="delete">On Delete</option>
                  <option value="status_change">On Status Change</option>
                </select>
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !workflowName}
          className="w-full py-3 bg-green-500 text-white font-semibold rounded hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <Save size={16} />
          {isSubmitting ? "Creating..." : "Create Workflow"}
        </button>
      </form>
    </div>
  );
}

