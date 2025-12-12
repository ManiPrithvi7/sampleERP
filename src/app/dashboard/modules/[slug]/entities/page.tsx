"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Plus, Edit, Trash2, Search } from "lucide-react";
import Link from "next/link";

export default function EntitiesPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const [entities, setEntities] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchEntities();
  }, [slug]);

  const fetchEntities = async () => {
    try {
      const response = await fetch(`/api/modules/by-slug/${slug}/entities`);
      if (response.ok) {
        const data = await response.json();
        setEntities(data.data.entities || []);
      }
    } catch (error) {
      console.error("Error fetching entities:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this record?")) return;

    try {
      const response = await fetch(`/api/entities/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchEntities();
      } else {
        alert("Failed to delete record");
      }
    } catch (error) {
      console.error("Error deleting entity:", error);
    }
  };

  const filteredEntities = entities.filter((entity) => {
    const searchLower = searchTerm.toLowerCase();
    return Object.values(entity).some((value) =>
      String(value).toLowerCase().includes(searchLower)
    );
  });

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="text-center py-12">Loading...</div>
      </div>
    );
  }

  // Get column headers from first entity
  const columns =
    entities.length > 0
      ? Object.keys(entities[0]).filter((key) => key !== "id")
      : [];

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold capitalize">{slug} Records</h1>
        <Link
          href={`/dashboard/modules/${slug}/entities/new`}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-2"
        >
          <Plus size={16} />
          Create New
        </Link>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search records..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg"
          />
        </div>
      </div>

      {/* Table */}
      {filteredEntities.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          {searchTerm ? "No records found." : "No records created yet."}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column}
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      {column.replace(/_/g, " ")}
                    </th>
                  ))}
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredEntities.map((entity) => (
                  <tr key={entity.id as string}>
                    {columns.map((column) => (
                      <td key={column} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {String(entity[column] || "-")}
                      </td>
                    ))}
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() =>
                            router.push(`/dashboard/modules/${slug}/entities/${entity.id}/edit`)
                          }
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(entity.id as string)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

