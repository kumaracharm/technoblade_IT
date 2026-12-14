import React, { useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LayerInfo, RoomSpec } from '../types/blueprint';
import { CADBox } from './CADBox';
import { CADCylinder } from './CADPrimitives';
import { RoomFurniture } from './RoomFurniture';
import { useSceneTheme } from '../context/SceneThemeContext';

interface FloorPlaneProps {
  layer: LayerInfo;
  rooms: RoomSpec[];
  selectedRoomId: string | null;
  selectedLayerId: string;
  onSelectRoom: (room: RoomSpec) => void;
  onHoverRoom?: (room: RoomSpec | null) => void;
  yElevation: number;
  powerCutRoomIds: Set<string>;
}

const StairFlight: React.FC<{
  position: [number, number, number];
  steps?: number;
  width?: number;
  totalHeight?: number;
  totalDepth?: number;
  reverse?: boolean;
  isDimmed?: boolean;
}> = ({
  position,
  steps = 7,
  width = 1.0,
  totalHeight = 1.8,
  totalDepth = 2.4,
  reverse = false,
  isDimmed = false,
}) => {
  const stepH = totalHeight / steps;
  const stepD = totalDepth / steps;

  return (
    <group position={position}>
      {Array.from({ length: steps }).map((_, i) => {
        const y = stepH * (i + 0.5);
        const z = reverse ? totalDepth / 2 - stepD * (i + 0.5) : -totalDepth / 2 + stepD * (i + 0.5);
        return (
          <CADBox
            key={i}
            position={[0, y, z]}
            size={[width, stepH * 0.9, stepD * 1.05]}
            realisticColor="#94a3b8"
            roughness={0.7}
            fillOpacity={0.22}
            isDimmed={isDimmed}
            hideEdgesInRealistic
          />
        );
      })}
    </group>
  );
};

const AnimatedElevatorCab: React.FC<{ maxTravel: number; isDimmed?: boolean }> = ({
  maxTravel,
  isDimmed = false,
}) => {
  const cabRef = useRef<THREE.Group>(null);
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  useFrame(({ clock }) => {
    if (!cabRef.current) return;
    const t = clock.getElapsedTime();
    const normalized = (Math.sin(t * 0.45) + 1) / 2;
    cabRef.current.position.y = 1.1 + normalized * maxTravel;
  });

  return (
    <group ref={cabRef} position={[15.45, 1.1, -2.0]}>
      <CADBox
        size={[1.65, 2.1, 1.65]}
        color="#38bdf8"
        realisticColor="#1e293b"
        metalness={0.7}
        roughness={0.25}
        fillOpacity={0.25}
        isDimmed={isDimmed}
      />
      <CADBox
        position={[0, 0.2, 0]}
        size={[1.55, 1.3, 1.55]}
        realisticColor="#bae6fd"
        emissive={isBlueprint ? '#000000' : '#38bdf8'}
        emissiveIntensity={isBlueprint ? 0 : 0.45}
        realisticOpacity={0.5}
        fillOpacity={0.18}
        isDimmed={isDimmed}
        hideEdgesInRealistic
      />
    </group>
  );
};

export const FloorPlane: React.FC<FloorPlaneProps> = ({
  layer,
  rooms,
  selectedRoomId,
  selectedLayerId,
  onSelectRoom,
  onHoverRoom,
  yElevation,
  powerCutRoomIds,
}) => {
  const { renderMode, showLabels } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const isFloorDimmed = selectedLayerId !== 'all' && selectedLayerId !== layer.id;
  const isIsolatedMode = Boolean(selectedRoomId);

  const columnXs = [-15, -7.5, 0, 7.5, 15];
  const columnZs = [-8, 0, 8];
  const mullionXs = [-16.8, -13.4, -10, -6.6, -3.2, 0.2, 3.6, 7, 10.4, 13.8, 16.8];

  return (
    <group position={[0, yElevation, 0]}>
      {!isIsolatedMode && (
        <>
          {/* Structural Concrete Floor Slab (34m x 0.28m x 19m) */}
          <CADBox
            position={[0, 0.14, 0]}
            size={[34, 0.28, 19]}
            color="#07264d"
            realisticColor="#475569"
            roughness={0.78}
            metalness={0.12}
            fillOpacity={0.16}
            lineColor="#FFFFFF"
            isDimmed={isFloorDimmed}
            castShadow
            receiveShadow
            showEdgesInRealistic
          />

      {/* Perimeter Architectural Slab Fascia Trim */}
      <CADBox
        position={[0, 0.14, 9.55]}
        size={[34.2, 0.32, 0.12]}
        realisticColor="#94a3b8"
        metalness={0.45}
        roughness={0.4}
        fillOpacity={0.24}
        isDimmed={isFloorDimmed}
        hideEdgesInRealistic
      />
      <CADBox
        position={[0, 0.14, -9.55]}
        size={[34.2, 0.32, 0.12]}
        realisticColor="#94a3b8"
        metalness={0.45}
        roughness={0.4}
        fillOpacity={0.24}
        isDimmed={isFloorDimmed}
        hideEdgesInRealistic
      />

      {/* Floor Plane Elevation Marker Tag */}
      {showLabels && !isFloorDimmed && (
        <Html position={[-18.6, 1.4, 0]} center distanceFactor={28} zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap px-2 py-0.5 border border-white/35 bg-[#07264d]/95 text-[9px] font-mono text-white/90 tracking-wider shadow">
            <span className="font-bold text-sky-300">{layer.planeNumber}</span>
            <span className="text-white/50 mx-1">•</span>
            <span>+{layer.elevationY.toFixed(1)}m</span>
          </div>
        </Html>
      )}

      {/* Structural Columns with Base & Capital Collars */}
      {columnXs.map((cx, i) =>
        columnZs.map((cz, j) => (
          <group key={`col-${i}-${j}`} position={[cx, 1.9, cz]}>
            <CADBox
              size={[0.38, 3.55, 0.38]}
              color="#0B3B75"
              realisticColor="#94a3b8"
              metalness={0.35}
              roughness={0.5}
              fillOpacity={0.1}
              isDimmed={isFloorDimmed}
            />
            <CADBox
              position={[0, -1.65, 0]}
              size={[0.56, 0.18, 0.56]}
              realisticColor="#64748b"
              metalness={0.5}
              isDimmed={isFloorDimmed}
              hideEdgesInRealistic
            />
          </group>
        ))
      )}

      {/* Architectural Curtain Wall Mullions & Glazed Envelope (Floors Ground, 1, 2) */}
      {layer.id !== 'roof' && (
        <group>
          {/* South & North Mullion Frames */}
          {mullionXs.map((mx, idx) => (
            <React.Fragment key={`mul-${idx}`}>
              <CADBox
                position={[mx, 1.9, 9.48]}
                size={[0.1, 3.55, 0.14]}
                realisticColor="#64748b"
                metalness={0.7}
                roughness={0.3}
                fillOpacity={0.18}
                isDimmed={isFloorDimmed}
                hideEdgesInRealistic
              />
              <CADBox
                position={[mx, 1.9, -9.48]}
                size={[0.1, 3.55, 0.14]}
                realisticColor="#64748b"
                metalness={0.7}
                roughness={0.3}
                fillOpacity={0.18}
                isDimmed={isFloorDimmed}
                hideEdgesInRealistic
              />
            </React.Fragment>
          ))}

          {/* Subtle Glazed Curtain-Wall Sheathing on South & North Facades */}
          <CADBox
            position={[0, 1.9, 9.48]}
            size={[33.6, 3.35, 0.04]}
            realisticColor="#38bdf8"
            realisticOpacity={0.07}
            fillOpacity={0.02}
            isDimmed={isFloorDimmed}
            castShadow={false}
            hideEdgesInRealistic
          />
          <CADBox
            position={[0, 1.9, -9.48]}
            size={[33.6, 3.35, 0.04]}
            realisticColor="#38bdf8"
            realisticOpacity={0.07}
            fillOpacity={0.02}
            isDimmed={isFloorDimmed}
            castShadow={false}
            hideEdgesInRealistic
          />

          {/* Architectural Sun-Shading Louver Fins on Academic Floors 1 & 2 */}
          {(layer.id === 'floor1' || layer.id === 'floor2') && (
            <group>
              <CADBox
                position={[-4.0, 3.45, 9.85]}
                size={[21.5, 0.08, 0.65]}
                realisticColor="#cbd5e1"
                metalness={0.6}
                roughness={0.3}
                fillOpacity={0.2}
                isDimmed={isFloorDimmed}
                hideEdgesInRealistic
              />
              <CADBox
                position={[-4.0, 3.1, 9.78]}
                size={[21.5, 0.06, 0.5]}
                realisticColor="#94a3b8"
                metalness={0.6}
                roughness={0.3}
                fillOpacity={0.18}
                isDimmed={isFloorDimmed}
                hideEdgesInRealistic
              />
            </group>
          )}
        </group>
      )}

      {/* Ground Floor East Entrance Canopy */}
      {layer.id === 'ground' && (
        <group position={[17.8, 3.1, 0]}>
          <CADBox
            size={[2.6, 0.16, 5.4]}
            realisticColor="#334155"
            metalness={0.6}
            roughness={0.35}
            isDimmed={isFloorDimmed}
          />
          <CADCylinder
            position={[1.0, -1.5, -2.2]}
            args={[0.1, 0.1, 3.0, 10]}
            realisticColor="#94a3b8"
            metalness={0.8}
            isDimmed={isFloorDimmed}
          />
          <CADCylinder
            position={[1.0, -1.5, 2.2]}
            args={[0.1, 0.1, 3.0, 10]}
            realisticColor="#94a3b8"
            metalness={0.8}
            isDimmed={isFloorDimmed}
          />
        </group>
      )}

      {/* East Vertical Circulation Core: Glass Elevator Shaft & Switchback Staircase */}
      {layer.id !== 'roof' ? (
        <group>
          {/* Glass Elevator Shaft Framing */}
          <CADBox
            position={[15.45, 1.9, -2.0]}
            size={[2.1, 3.55, 2.1]}
            color="#38bdf8"
            realisticColor="#7dd3fc"
            realisticOpacity={0.14}
            fillOpacity={0.08}
            isDimmed={isFloorDimmed}
            castShadow={false}
          />
          {/* Animated Elevator Cab (rendered once on ground core) */}
          {layer.id === 'ground' && <AnimatedElevatorCab maxTravel={11.0} isDimmed={isFloorDimmed} />}

          {/* Switchback Staircase Core */}
          <group position={[15.45, 0.28, 2.0]}>
            {/* Lower Flight */}
            <StairFlight position={[-0.5, 0, 0]} steps={7} width={0.95} totalHeight={1.75} totalDepth={2.5} isDimmed={isFloorDimmed} />
            {/* Mid Landing Slab */}
            <CADBox
              position={[0, 1.75, 1.55]}
              size={[2.1, 0.14, 0.9]}
              realisticColor="#64748b"
              isDimmed={isFloorDimmed}
            />
            {/* Upper Return Flight */}
            <StairFlight position={[0.5, 1.75, 0]} steps={7} width={0.95} totalHeight={1.75} totalDepth={2.5} reverse isDimmed={isFloorDimmed} />
            {/* Stairwell Glass Guardrail */}
            <CADBox
              position={[-1.02, 1.75, 0.3]}
              size={[0.06, 3.2, 3.2]}
              realisticColor="#38bdf8"
              realisticOpacity={0.12}
              fillOpacity={0.06}
              isDimmed={isFloorDimmed}
              castShadow={false}
            />
          </group>
        </group>
      ) : (
        /* Roof Level Elevator Machine Cap & Perimeter Safety Parapet */
        <group>
          <CADBox
            position={[15.45, 1.25, -2.0]}
            size={[2.3, 2.2, 2.3]}
            realisticColor="#334155"
            metalness={0.5}
            isDimmed={isFloorDimmed}
          />
          {/* Stairhead Penthouse Access */}
          <CADBox
            position={[15.45, 1.15, 2.0]}
            size={[2.3, 2.0, 3.4]}
            realisticColor="#475569"
            metalness={0.4}
            isDimmed={isFloorDimmed}
          />
          {/* Rooftop Perimeter Glass & Steel Safety Parapet */}
          <CADBox position={[0, 0.72, 9.45]} size={[34, 0.9, 0.12]} realisticColor="#64748b" realisticOpacity={0.55} fillOpacity={0.12} isDimmed={isFloorDimmed} />
          <CADBox position={[0, 0.72, -9.45]} size={[34, 0.9, 0.12]} realisticColor="#64748b" realisticOpacity={0.55} fillOpacity={0.12} isDimmed={isFloorDimmed} />
          <CADBox position={[-16.95, 0.72, 0]} size={[0.12, 0.9, 19]} realisticColor="#64748b" realisticOpacity={0.55} fillOpacity={0.12} isDimmed={isFloorDimmed} />
          <CADBox position={[16.95, 0.72, 0]} size={[0.12, 0.9, 19]} realisticColor="#64748b" realisticOpacity={0.55} fillOpacity={0.12} isDimmed={isFloorDimmed} />
        </group>
      )}

      {/* Central Corridor Glazed Partitions, Floor Strip & Ceiling Light Strips (Floors 1 & 2) */}
      {(layer.id === 'floor1' || layer.id === 'floor2') && (
        <group position={[0, 0.28, 0]}>
          {/* Corridor Flooring Accent Strip */}
          <CADBox
            position={[-2.0, 0.02, 0]}
            size={[25.5, 0.03, 2.2]}
            realisticColor="#334155"
            roughness={0.5}
            fillOpacity={0.08}
            isDimmed={isFloorDimmed}
            hideEdgesInRealistic
          />
          {/* Glazed Corridor North & South Partitions */}
          <CADBox
            position={[-4.0, 1.55, 1.15]}
            size={[21.5, 3.05, 0.08]}
            realisticColor="#bae6fd"
            realisticOpacity={0.14}
            fillOpacity={0.05}
            isDimmed={isFloorDimmed}
            castShadow={false}
          />
          <CADBox
            position={[-4.0, 1.55, -1.15]}
            size={[21.5, 3.05, 0.08]}
            realisticColor="#bae6fd"
            realisticOpacity={0.14}
            fillOpacity={0.05}
            isDimmed={isFloorDimmed}
            castShadow={false}
          />
          {/* Corridor LED Ceiling Light Bars */}
          {[-11, -5, 1, 7, 12].map((lx, idx) => (
            <CADBox
              key={`cled-${idx}`}
              position={[lx, 3.2, 0]}
              size={[2.4, 0.06, 0.22]}
              realisticColor="#e0f2fe"
              emissive={isBlueprint ? '#000000' : '#bae6fd'}
              emissiveIntensity={isBlueprint ? 0 : 0.75}
              isDimmed={isFloorDimmed}
              hideEdgesInRealistic
            />
          ))}

          {/* East Collaboration Atrium Lounge (Floor 1 only; Floor 2 hosts AIML-205) */}
          {layer.id === 'floor1' && (
            <group position={[10.5, 0, 4.6]}>
              <CADBox
                position={[0, 0.03, 0]}
                size={[6.4, 0.05, 6.2]}
                realisticColor="#3b4c63"
                fillOpacity={0.1}
                isDimmed={isFloorDimmed}
                hideEdgesInRealistic
              />
              {/* Lounge Collaboration Tables & Pods */}
              {[-1.5, 1.5].map((ox, i) => (
                <group key={`pod-${i}`} position={[ox, 0.4, 0]}>
                  <CADCylinder args={[0.85, 0.85, 0.08, 16]} realisticColor="#e2e8f0" isDimmed={isFloorDimmed} />
                  <CADCylinder position={[0, -0.2, 0]} args={[0.12, 0.25, 0.4, 10]} realisticColor="#475569" isDimmed={isFloorDimmed} />
                  <CADBox position={[0, -0.15, 1.05]} size={[0.55, 0.45, 0.5]} realisticColor="#0284c7" isDimmed={isFloorDimmed} />
                  <CADBox position={[0, -0.15, -1.05]} size={[0.55, 0.45, 0.5]} realisticColor="#0284c7" isDimmed={isFloorDimmed} />
                </group>
              ))}
            </group>
          )}
        </group>
      )}
        </>
      )}

      {/* Rooms on this Floor */}
      {rooms.map((room) => {
        const isSelected = selectedRoomId === room.id;
        if (isIsolatedMode && !isSelected) return null;
        const isHovered = hoveredId === room.id;
        const isRoomDimmed = (Boolean(selectedRoomId) && !isSelected) || isFloorDimmed;
        const isPowerCut = powerCutRoomIds.has(room.id);

        const wallColor = isPowerCut
          ? '#1e293b'
          : room.criticality === 'CRITICAL'
            ? '#0ea5e9'
            : room.criticality === 'HIGH'
              ? '#38bdf8'
              : '#94a3b8';

        return (
          <group key={room.id} position={room.position}>
            {isIsolatedMode && isSelected ? (
              /* Isolated Individual Room Cutaway with Solid Architectural Walls */
              <group>
                {/* Solid Interior Floor Slab */}
                <CADBox
                  position={[0, -room.dimensions.height / 2, 0]}
                  size={[room.dimensions.width + 0.3, 0.24, room.dimensions.depth + 0.3]}
                  realisticColor="#334155"
                  roughness={0.75}
                  showEdgesInRealistic
                  receiveShadow
                />
                {/* Solid Back (North) Wall */}
                <CADBox
                  position={[0, 0, -room.dimensions.depth / 2]}
                  size={[room.dimensions.width + 0.3, room.dimensions.height, 0.22]}
                  realisticColor="#cbd5e1"
                  roughness={0.6}
                  showEdgesInRealistic
                  castShadow
                  receiveShadow
                />
                {/* Solid Left (West) Wall */}
                <CADBox
                  position={[-room.dimensions.width / 2, 0, 0]}
                  size={[0.22, room.dimensions.height, room.dimensions.depth]}
                  realisticColor="#e2e8f0"
                  roughness={0.6}
                  showEdgesInRealistic
                  castShadow
                  receiveShadow
                />
                {/* Solid Right (East) Wall */}
                <CADBox
                  position={[room.dimensions.width / 2, 0, 0]}
                  size={[0.22, room.dimensions.height, room.dimensions.depth]}
                  realisticColor="#e2e8f0"
                  roughness={0.6}
                  showEdgesInRealistic
                  castShadow
                  receiveShadow
                />
                {/* Interior Room Lighting */}
                <pointLight position={[0, room.dimensions.height / 2 + 1.2, 1.0]} intensity={1.4} distance={22} color="#f8fafc" />
                {/* All Room Furniture & Equipment */}
                <RoomFurniture roomId={room.id} isDimmed={false} />
              </group>
            ) : (
              <>
                {/* Room Floor Slab Pad */}
                <CADBox
                  position={[0, -room.dimensions.height / 2 + 0.04, 0]}
                  size={[room.dimensions.width - 0.1, 0.06, room.dimensions.depth - 0.1]}
                  realisticColor={room.id === 'BUS-01' ? '#27313f' : '#334155'}
                  roughness={0.7}
                  fillOpacity={0.14}
                  isDimmed={isRoomDimmed}
                  hideEdgesInRealistic
                />

                {/* Room Glass Architectural Envelope */}
                <CADBox
                  size={[room.dimensions.width, room.dimensions.height, room.dimensions.depth]}
                  color={isPowerCut ? '#051833' : '#0B3B75'}
                  realisticColor={wallColor}
                  realisticOpacity={isSelected ? 0.22 : isHovered ? 0.16 : 0.08}
                  fillOpacity={isSelected ? 0.26 : 0.12}
                  lineColor={isSelected ? '#FFFFFF' : isPowerCut ? 'rgba(255,255,255,0.4)' : '#FFFFFF'}
                  isHighlighted={isSelected}
                  isHovered={isHovered}
                  isDimmed={isRoomDimmed}
                  castShadow={false}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectRoom(room);
                  }}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHoveredId(room.id);
                    onHoverRoom?.(room);
                    document.body.style.cursor = 'pointer';
                  }}
                  onPointerOut={(e) => {
                    e.stopPropagation();
                    setHoveredId((prev) => (prev === room.id ? null : prev));
                    onHoverRoom?.(null);
                    document.body.style.cursor = 'auto';
                  }}
                >
                  {/* Detailed 3D Interior Assets */}
                  <RoomFurniture roomId={room.id} isDimmed={isRoomDimmed} />

                  {/* Crisp 3D Room Code Callout Badge */}
                  {showLabels && !isRoomDimmed && (
                    <Html
                      position={[0, room.dimensions.height / 2 + 0.42, 0]}
                      center
                      distanceFactor={26}
                      zIndexRange={[15, 0]}
                    >
                      <div
                        className={`pointer-events-none whitespace-nowrap px-1.5 py-0.5 border font-mono text-[9px] tracking-wider transition-all shadow ${
                          isSelected
                            ? 'bg-sky-500 border-white text-white font-bold scale-110'
                            : isHovered
                              ? 'bg-[#07264d]/95 border-sky-300 text-sky-200 font-semibold'
                              : 'bg-[#07264d]/80 border-white/35 text-white/90'
                        }`}
                      >
                        {room.code}
                      </div>
                    </Html>
                  )}
                </CADBox>
              </>
            )}
          </group>
        );
      })}
    </group>
  );
};
