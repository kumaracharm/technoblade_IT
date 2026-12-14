export type LayerId = 'all' | 'ground' | 'floor1' | 'floor2' | 'roof';
export type RenderMode = 'realistic' | 'blueprint';

export interface MapVisibility {
  power: boolean;
  data: boolean;
  hvac: boolean;
  labels: boolean;
  site: boolean;
}

export interface RoomSpec {
  id: string;
  name: string;
  code: string;
  layerId: LayerId;
  department: string;
  capacity: number | string;
  powerBusConnection: string;
  networkNode: string;
  standardLoadKW: number;
  criticality: 'HIGH' | 'MEDIUM' | 'STANDARD' | 'CRITICAL';
  description: string;
  dimensions: { width: number; depth: number; height: number };
  position: [number, number, number]; // x, y, z relative to floor center
  equipment: string[];
  backendEntityId?: string;
}

export interface ConduitPoint {
  x: number;
  y: number;
  z: number;
}

export interface ConduitLine {
  id: string;
  type: 'POWER' | 'DATA' | 'HVAC';
  sourceRoomId: string;
  targetRoomId: string;
  points: [number, number, number][];
  voltage?: string;
  bandwidth?: string;
}

export interface LayerInfo {
  id: LayerId;
  planeNumber: string;
  title: string;
  subtitle: string;
  elevationY: number;
  roomCount: number;
  accentCode: string;
}
