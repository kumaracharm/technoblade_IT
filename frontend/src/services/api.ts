/**
 * OMNIS-X API Client Service.
 * Integrates with FastAPI backend (/api/v1/...) with transparent authentication
 * Errors are thrown with the backend detail; no mock fallbacks.
 */

import {
  CampusEntity,
  OperationalState,
  EntityRelationship,
  TelemetryEvent,
  Incident,
  WorkOrder,
  CampusOverview,
} from "@/types/digital-twin";
import { AuthService } from "./auth";
import { API_BASE } from "./config";

export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const session = AuthService.getSession();
  if (session?.token) {
    headers["Authorization"] = `Bearer ${session.token}`;
  }
  return headers;
}

const DEFAULT_HEADERS = new Proxy({} as Record<string, string>, {
  get: (_target, prop: string) => (getAuthHeaders() as any)[prop],
  has: (_target, prop: string) => prop in getAuthHeaders(),
  ownKeys: () => Object.keys(getAuthHeaders()),
  getOwnPropertyDescriptor: (_target, prop: string) =>
    Object.getOwnPropertyDescriptor(getAuthHeaders(), prop),
});

async function errDetail(res: Response): Promise<string> {
  if (res.status === 401 && typeof window !== "undefined") {
    // Token expired or invalid: drop the session so the user logs in again instead of seeing silent failures.
    AuthService.logout();
    window.location.href = "/";
    return "Session expired. Please log in again.";
  }
  const e = await res.json().catch(() => ({}));
  const d = e.detail;
  const text = Array.isArray(d)
    ? d.map((x: any) => `${(x.loc || []).slice(1).join(".")}: ${x.msg}`).join("; ")
    : typeof d === "string"
    ? d
    : d
    ? JSON.stringify(d)
    : "";
  return text ? `${text} (HTTP ${res.status})` : `HTTP ${res.status}`;
}

export class DigitalTwinApi {
  static async getWorkOrders(): Promise<WorkOrder[]> {
    const res = await fetch(`${API_BASE}/work-orders`, { headers: DEFAULT_HEADERS, cache: "no-store" });
    if (!res.ok) throw new Error(await errDetail(res));
    const data = await res.json();
    return Array.isArray(data) ? data : data.work_orders || [];
  }

  /** PATCH /work-orders/{id}. Throws the backend's detail on 4xx. */
  static async updateWorkOrderStatus(workOrderId: string, status: string, notes?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/work-orders/${workOrderId}`, {
      method: "PATCH",
      headers: DEFAULT_HEADERS,
      body: JSON.stringify({ status, ...(notes ? { resolution_notes: notes } : {}) }),
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return res.json();
  }

  /** Impact analysis for an incident: affected_entities with resulting_impact_state. */
  static async getIncidentAnalysis(incidentId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/incidents/${incidentId}/analysis`, { headers: DEFAULT_HEADERS, cache: "no-store" });
    if (res.status === 404) return null; // not analysed yet
    if (!res.ok) throw new Error(await errDetail(res));
    return res.json();
  }

  static async createIncident(body: {
    title: string;
    description: string;
    root_entity_id: string;
    priority: string;
    source_type?: string;
    metadata_json?: Record<string, any>;
  }): Promise<Incident> {
    const res = await fetch(`${API_BASE}/incidents`, { method: "POST", headers: DEFAULT_HEADERS, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(await errDetail(res));
    return res.json();
  }

  static async getInboxMessages(): Promise<any[]> {
    const res = await fetch(`${API_BASE}/inbox/messages`, { headers: DEFAULT_HEADERS, cache: "no-store" });
    if (!res.ok) throw new Error(await errDetail(res));
    const data = await res.json();
    return Array.isArray(data) ? data : data.messages || [];
  }
  /**
   * Fetch all campus entities with operational state
   */
  static async getEntities(): Promise<CampusEntity[]> {
    try {
      const res = await fetch(`${API_BASE}/campus/entities`, {
        headers: DEFAULT_HEADERS,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(await errDetail(res));
      return await res.json();
    } catch (err) {
      throw err;
    }
  }

  /**
   * Fetch individual entity details
   */
  static async getEntity(entityId: string): Promise<CampusEntity | null> {
    try {
      const res = await fetch(`${API_BASE}/campus/entities/${entityId}`, {
        headers: DEFAULT_HEADERS,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(await errDetail(res));
      return await res.json();
    } catch (err) {
      console.warn(`Error fetching entity ${entityId}:`, err);
      return null;
    }
  }

  /**
   * Fetch all dependency relationships
   */
  static async getRelationships(): Promise<EntityRelationship[]> {
    const res = await fetch(`${API_BASE}/campus/relationships`, {
      headers: DEFAULT_HEADERS,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Fetch whole campus computational graph representation
   */
  static async getGraph(): Promise<{ nodes: any[]; edges: any[] }> {
    const res = await fetch(`${API_BASE}/campus/graph`, {
      headers: DEFAULT_HEADERS,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Emergency Demonstration Controls API
   */
  static async getDemoStatus(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/demo/status`, { headers: DEFAULT_HEADERS, cache: "no-store" });
      if (!res.ok) throw new Error(await errDetail(res));
      return await res.json();
    } catch (err) {
      return null;
    }
  }

  static async getDemoState(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/demo/state`, { headers: DEFAULT_HEADERS, cache: "no-store" });
      if (!res.ok) throw new Error(await errDetail(res));
      return await res.json();
    } catch (err) {
      return null;
    }
  }

  static async triggerDemoInterrupt(): Promise<any> {
    const res = await fetch(`${API_BASE}/demo/interrupt`, { method: "POST", headers: DEFAULT_HEADERS });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  static async triggerDemoRecovery(): Promise<any> {
    const res = await fetch(`${API_BASE}/demo/recovery`, { method: "POST", headers: DEFAULT_HEADERS });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  static async triggerDemoRestore(): Promise<any> {
    const res = await fetch(`${API_BASE}/demo/restore`, { method: "POST", headers: DEFAULT_HEADERS });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  static async triggerScenarioStart(scenario = "FEEDER_FAILURE", entityId = "FEEDER-LABS-F1"): Promise<any> {
    const res = await fetch(`${API_BASE}/demo/scenario/start`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
      body: JSON.stringify({ scenario, entity_id: entityId }),
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  static async triggerScenarioStop(): Promise<any> {
    const res = await fetch(`${API_BASE}/demo/scenario/stop`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  static async triggerScenarioRestore(): Promise<any> {
    const res = await fetch(`${API_BASE}/demo/scenario/restore`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Five Controlled Incident Scenarios API
   */
  static async getScenarios(): Promise<any> {
    const res = await fetch(`${API_BASE}/demo/scenarios`, { headers: DEFAULT_HEADERS, cache: "no-store" });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  static async selectScenario(scenario: string, action: string = "start"): Promise<any> {
    const res = await fetch(`${API_BASE}/demo/scenario/select`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
      body: JSON.stringify({ scenario, action }),
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Incident Event Replay Engine API (Innovation)
   */
  static async getReplays(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/demo/replays`, { headers: DEFAULT_HEADERS, cache: "no-store" });
      if (!res.ok) throw new Error(await errDetail(res));
      return await res.json();
    } catch (err) {
      return { replays: [] };
    }
  }

  static async getReplayTimeline(incidentId: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/demo/replay/${incidentId}`, { headers: DEFAULT_HEADERS, cache: "no-store" });
      if (!res.ok) throw new Error(await errDetail(res));
      return await res.json();
    } catch (err) {
      return null;
    }
  }

  /**
   * Fetch upstream and downstream dependencies for an entity
   */
  static async getEntityDependencies(entityId: string): Promise<{
    upstream: any[];
    downstream: any[];
  }> {
    const res = await fetch(`${API_BASE}/campus/entities/${entityId}/dependencies`, {
      headers: DEFAULT_HEADERS,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(await errDetail(res));
    const data = await res.json();
    return {
      upstream: Array.isArray(data.upstream_dependencies)
        ? data.upstream_dependencies
        : Array.isArray(data.upstream)
        ? data.upstream
        : [],
      downstream: Array.isArray(data.downstream_dependencies)
        ? data.downstream_dependencies
        : Array.isArray(data.downstream)
        ? data.downstream
        : [],
    };
  }

  /**
   * Fetch historical or real-time telemetry events
   */
  static async getTelemetryEvents(
    entityId?: string,
    metricName?: string,
    limit: number = 60
  ): Promise<TelemetryEvent[]> {
    const params = new URLSearchParams();
    if (entityId) params.append("entity_id", entityId);
    if (metricName) params.append("metric_name", metricName);
    params.append("limit", limit.toString());

    const res = await fetch(`${API_BASE}/events?${params.toString()}`, {
      headers: DEFAULT_HEADERS,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Ingest raw sensor telemetry event
   */
  static async postTelemetryEvent(eventData: Partial<TelemetryEvent>): Promise<any> {
    const res = await fetch(`${API_BASE}/events`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
      body: JSON.stringify(eventData),
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * List all campus incidents
   */
  static async getIncidents(): Promise<Incident[]> {
    try {
      const res = await fetch(`${API_BASE}/incidents`, {
        headers: DEFAULT_HEADERS,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(await errDetail(res));
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.incidents || [];
      // The API sends `priority`; the UI reads `severity`. Keep both names.
      return list.map((i: any) => ({ ...i, severity: i.severity ?? i.priority ?? "MEDIUM" }));
    } catch (err) {
      console.warn("Error fetching incidents:", err);
      throw err; // don't pretend there are no incidents
    }
  }

  /**
   * Analyze incident impact propagation via Engine 3, 4, 5, 6
   */
  static async analyzeIncident(incidentId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/incidents/${incidentId}/analyze`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Create shadow simulation experiment
   */
  static async createSimulation(simData: {
    name: string;
    description?: string;
    target_entity_id: string;
    injected_failure_type?: string;
    parameters?: Record<string, any>;
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/simulations`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
      body: JSON.stringify({
        name: simData.name,
        description: simData.description || "",
        target_entity_id: simData.target_entity_id,
        injected_failure_type: simData.injected_failure_type || "POWER_OUTAGE",
        parameters: simData.parameters || {},
      }),
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Execute counterfactual simulation
   */
  static async executeSimulation(simId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/simulations/${simId}/run`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Fetch campus health and resilience overview
   */
  static async getCampusOverview(): Promise<CampusOverview> {
    const res = await fetch(`${API_BASE}/analytics/overview`, {
      headers: DEFAULT_HEADERS,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Fetch 0-100 Multi-Criteria Institutional Resilience Index
   */
  static async getResilienceIndex(): Promise<any> {
    const res = await fetch(`${API_BASE}/analytics/resilience-index`, {
      headers: DEFAULT_HEADERS,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Fetch Single Points of Failure (SPOF) graph discovery
   */
  static async getSPOF(): Promise<any> {
    const res = await fetch(`${API_BASE}/analytics/spof`, {
      headers: DEFAULT_HEADERS,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Fetch ML model catalog
   */
  static async getMLModels(): Promise<any> {
    const res = await fetch(`${API_BASE}/ml/models`, {
      headers: DEFAULT_HEADERS,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Run live ML inference
   */
  static async predictML(payload: {
    model_type: string;
    entity_id: string;
    features: Record<string, any>;
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/ml/predict`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Submit an incident report (Student/Staff portal or operator)
   */
  static async reportIncident(data: {
    title: string;
    description: string;
    source_entity_id: string;
    severity?: string;
    reporter_role?: string;
  }): Promise<any> {
    const res = await fetch(`${API_BASE}/incidents`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
      body: JSON.stringify({
        title: data.title,
        description: data.description,
        root_entity_id: data.source_entity_id,
        priority: data.severity || "MEDIUM",
      }),
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Human Approval Gate for Incident Recommendation
   */
  static async approveRecommendation(
    incidentId: string,
    action: "APPROVE" | "REJECT",
    alternativeId: string = "ALT-BALANCED",
    notes: string = ""
  ): Promise<any> {
    const endpoint = action === "APPROVE" ? "approve" : "reject";
    const res = await fetch(`${API_BASE}/incidents/${incidentId}/${endpoint}`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
      // ApprovalRequest: plan_id (optional), decision, comments. alternativeId is not part of the backend contract.
      body: JSON.stringify({
        decision: action === "APPROVE" ? "APPROVED" : "REJECTED",
        comments: notes || (action === "APPROVE" ? "Approved by Admin" : "Rejected by Admin"),
      }),
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Dispatch Work Order for Incident
   */
  static async createWorkOrder(incidentId: string, woData: any): Promise<any> {
    const res = await fetch(`${API_BASE}/incidents/${incidentId}/work-orders`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
      body: JSON.stringify(woData),
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }

  /**
   * Verify Incident Resolution
   */
  static async verifyResolution(incidentId: string, note: string = "Verified nominal"): Promise<any> {
    const res = await fetch(`${API_BASE}/incidents/${incidentId}/verify?note=${encodeURIComponent(note)}`, {
      method: "POST",
      headers: DEFAULT_HEADERS,
    });
    if (!res.ok) throw new Error(await errDetail(res));
    return await res.json();
  }
}
