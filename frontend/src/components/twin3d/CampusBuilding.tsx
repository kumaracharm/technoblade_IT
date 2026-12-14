import React from 'react';
import { LAYERS, ROOMS } from './data/campusData';
import { RoomSpec } from './types/blueprint';
import { FloorPlane } from './FloorPlane';

interface CampusBuildingProps {
  explodedDistance: number;
  selectedLayerId: string;
  selectedRoom: RoomSpec | null;
  onSelectRoom: (room: RoomSpec) => void;
  onHoverRoom?: (room: RoomSpec | null) => void;
  powerCutRoomIds: Set<string>;
  roomColors?: Record<string, string>;
}

export const CampusBuilding: React.FC<CampusBuildingProps> = ({
  explodedDistance,
  selectedLayerId,
  selectedRoom,
  onSelectRoom,
  onHoverRoom,
  powerCutRoomIds,
  roomColors
}) => {
  return (
    <group position={[0, 0, 0]}>
      {LAYERS.map((layer, index) => {
        if (selectedRoom && selectedRoom.layerId !== layer.id) {
          return null;
        }
        if (!selectedRoom && selectedLayerId !== 'all' && selectedLayerId !== layer.id) {
          return null;
        }
        // Exploded elevation: base elevation + index * explodedDistance
        const yElevation = layer.elevationY + index * explodedDistance;
        const layerRooms = ROOMS.filter(r => r.layerId === layer.id);

        return (
          <FloorPlane
            key={layer.id}
            layer={layer}
            rooms={layerRooms}
            selectedRoomId={selectedRoom?.id || null}
            selectedLayerId={selectedLayerId}
            onSelectRoom={onSelectRoom}
            onHoverRoom={onHoverRoom}
            yElevation={yElevation}
            powerCutRoomIds={powerCutRoomIds}
            roomColors={roomColors}
          />
        );
      })}
    </group>
  );
};

