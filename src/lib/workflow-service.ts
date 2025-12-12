import prisma from "./prisma";
import { ApiError } from "./api-utils";

export class WorkflowService {
  async triggerWorkflows(
    event: string,
    moduleId: string,
    entityId: string,
    data: Record<string, unknown>
  ) {
    // Find active workflows for this module and event
    const workflows = await prisma.workflow.findMany({
      where: {
        triggerModuleId: moduleId,
        triggerEvent: event,
        isActive: true,
      },
    });

    for (const workflow of workflows) {
      try {
        // Check trigger conditions
        const shouldExecute = await this.evaluateConditions(
          workflow.triggerCondition as Record<string, unknown> | null,
          data
        );

        if (shouldExecute) {
          // Create workflow instance
          const instance = await prisma.workflowInstance.create({
            data: {
              workflowId: workflow.id,
              entityId: entityId,
              currentStep: "start",
              status: "running",
              executionData: data as any,
            },
          });

          // Execute in background (for MVP, we'll execute synchronously)
          await this.executeWorkflow(instance.id, workflow.config as any);
        }
      } catch (error) {
        console.error(`Workflow ${workflow.id} failed:`, error);
      }
    }
  }

  async executeWorkflow(instanceId: string, workflowConfig: {
    nodes: Array<{ id: string; type: string; data: Record<string, unknown> }>;
    edges: Array<{ source: string; target: string }>;
  }) {
    const instance = await prisma.workflowInstance.findUnique({
      where: { id: instanceId },
    });

    if (!instance) return;

    try {
      const { nodes, edges } = workflowConfig;

      // Find start node (trigger)
      const startNode = nodes.find((n) => n.type === "trigger");
      if (!startNode) {
        throw new Error("No trigger node found");
      }

      let currentNode = startNode;

      while (currentNode) {
        // Execute current node
        await this.executeNode(currentNode, instance);

        // Update instance state
        await prisma.workflowInstance.update({
          where: { id: instanceId },
          data: {
            currentStep: currentNode.id,
          },
        });

        // Find next node(s)
        const outgoingEdges = edges.filter((e) => e.source === currentNode.id);

        if (outgoingEdges.length === 0) {
          // End of workflow
          await prisma.workflowInstance.update({
            where: { id: instanceId },
            data: {
              status: "completed",
              completedAt: new Date(),
            },
          });
          break;
        }

        // For now, take first edge (implement branching logic later)
        const nextNodeId = outgoingEdges[0].target;
        currentNode = nodes.find((n) => n.id === nextNodeId) || null as any;
      }
    } catch (error: any) {
      await prisma.workflowInstance.update({
        where: { id: instanceId },
        data: {
          status: "failed",
          errorMessage: error.message,
        },
      });
    }
  }

  async executeNode(
    node: { id: string; type: string; data: Record<string, unknown> },
    instance: { id: string; entityId: string; executionData: any }
  ) {
    const { data } = node;

    switch (node.type) {
      case "action":
        await this.executeAction(data, instance);
        break;

      case "condition":
        await this.executeCondition(data, instance);
        break;

      case "delay":
        // For MVP, just log delay
        console.log(`Delay: ${data.duration || 0}ms`);
        break;

      default:
        console.log(`Executing node: ${node.type}`);
    }
  }

  async executeAction(
    actionData: Record<string, unknown>,
    instance: { id: string; entityId: string; executionData: any }
  ) {
    const actionType = actionData.actionType as string;

    switch (actionType) {
      case "notification":
        console.log("Sending notification:", actionData.config);
        // In production, integrate with email/SMS service
        break;

      case "update":
        console.log("Updating record:", actionData.config);
        // In production, update entity via data service
        break;

      case "create":
        console.log("Creating record:", actionData.config);
        // In production, create entity via data service
        break;

      default:
        console.log("Unknown action type:", actionType);
    }
  }

  async executeCondition(
    conditionData: Record<string, unknown>,
    instance: { id: string; entityId: string; executionData: any }
  ) {
    // For MVP, simple condition evaluation
    // In production, implement full condition engine
    console.log("Evaluating condition:", conditionData);
    return true;
  }

  async evaluateConditions(
    conditions: Record<string, unknown> | null,
    data: Record<string, unknown>
  ): Promise<boolean> {
    if (!conditions) return true;

    // Simple condition evaluation for MVP
    // In production, implement full condition engine
    return true;
  }
}

export const workflowService = new WorkflowService();

