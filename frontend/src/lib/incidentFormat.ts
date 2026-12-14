import { CampusEntity, Incident } from "@/types/digital-twin";
import { ROOMS } from "@/components/twin3d/data/campusData";

export const rootId = (i: Incident): string => (i as any).root_entity_id || i.root_cause_entity_id || "";

// Backend timestamps are naive UTC; add Z so the browser doesn't read them as local time.
export function relTime(iso?: string): string {
  if (!iso) return "";
  const t = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : iso + "Z");
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

export const newestFirst = (list: Incident[]): Incident[] =>
  [...list].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

/** Backend entity id of the 3D room for an incident, or null if not on the map. */
export function resolveRoomEntity(root: string, entities: CampusEntity[]): string | null {
  const onMap = (id: string) => ROOMS.some((r) => r.backendEntityId === id);
  let id: string | null | undefined = root;
  for (let n = 0; id && n < 10; n++) {
    if (onMap(id)) return id;
    id = entities.find((e) => e.entity_id === id)?.parent_entity_id;
  }
  const child = entities.find((e) => e.parent_entity_id === root && onMap(e.entity_id));
  if (child) return child.entity_id;
  // Floor closets, building or campus-wide faults have no room of their own: show the floor's
  // feeder room, else the substation, so a click always lands somewhere.
  const FLOOR_FALLBACK: Record<string, string> = { "FLOOR-G": "PANEL-ENG-MAIN", "FLOOR-1": "FEEDER-LABS-F1", "FLOOR-2": "FEEDER-CR-F2" };
  for (let id2: string | null | undefined = root, n = 0; id2 && n < 10; n++) {
    if (FLOOR_FALLBACK[id2]) return FLOOR_FALLBACK[id2];
    id2 = entities.find((e) => e.entity_id === id2)?.parent_entity_id;
  }
  return ROOMS.some((r) => r.backendEntityId === "SUBSTATION-01") ? "SUBSTATION-01" : null;
}
