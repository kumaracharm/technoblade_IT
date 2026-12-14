import { createContext } from "react";

export interface ReportTarget {
  objectName: string;
  kind: string; // pc | projector | smartboard | ac | light | bench | room | other
  roomId: string;
}

// null = reporting disabled (admin keeps its behaviour)
export const ReportContext = createContext<((t: ReportTarget) => void) | null>(null);
