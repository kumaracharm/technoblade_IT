import React from 'react';
import { CADBox } from './CADBox';
import { CADCylinder, CADSphere } from './CADPrimitives';
import { useSceneTheme } from './context/SceneThemeContext';

const ArchitecturalTree: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1,
}) => {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* Tree planter ring */}
      <CADCylinder
        position={[0, 0.08, 0]}
        args={[0.75, 0.85, 0.16, 12]}
        realisticColor="#475569"
        roughness={0.85}
        metalness={0.1}
      />
      {/* Trunk */}
      <CADCylinder
        position={[0, 0.9, 0]}
        args={[0.14, 0.2, 1.7, 10]}
        realisticColor="#6b4f3a"
        roughness={0.9}
        metalness={0.05}
      />
      {/* Multi-layered canopy */}
      <CADSphere
        position={[0, 2.35, 0]}
        radius={1.05}
        segments={12}
        color="#38bdf8"
        realisticColor="#2d6a4f"
        roughness={0.85}
        metalness={0.0}
      />
      <CADSphere
        position={[0.45, 2.05, 0.35]}
        radius={0.72}
        segments={10}
        color="#38bdf8"
        realisticColor="#40916c"
        roughness={0.85}
        metalness={0.0}
      />
      <CADSphere
        position={[-0.45, 2.1, -0.3]}
        radius={0.68}
        segments={10}
        color="#38bdf8"
        realisticColor="#52b788"
        roughness={0.85}
        metalness={0.0}
      />
    </group>
  );
};

const StreetLight: React.FC<{ position: [number, number, number]; rotationY?: number }> = ({
  position,
  rotationY = 0,
}) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Pole base */}
      <CADCylinder
        position={[0, 0.15, 0]}
        args={[0.16, 0.22, 0.3, 10]}
        realisticColor="#334155"
        metalness={0.7}
      />
      {/* Pole shaft */}
      <CADCylinder
        position={[0, 2.3, 0]}
        args={[0.06, 0.09, 4.2, 10]}
        realisticColor="#64748b"
        metalness={0.8}
        roughness={0.3}
      />
      {/* Lamp arm */}
      <CADBox
        position={[0.45, 4.35, 0]}
        size={[0.95, 0.08, 0.1]}
        realisticColor="#475569"
        metalness={0.8}
        hideEdgesInRealistic
      />
      {/* Luminaire head */}
      <CADBox
        position={[0.85, 4.28, 0]}
        size={[0.38, 0.08, 0.22]}
        realisticColor="#fef08a"
        emissive={isBlueprint ? '#000000' : '#fde047'}
        emissiveIntensity={isBlueprint ? 0 : 1.1}
        hideEdgesInRealistic
      />
    </group>
  );
};

export const CampusSite: React.FC<{ visible?: boolean }> = ({ visible = true }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  if (!visible) return null;

  const treePositions: { pos: [number, number, number]; scale: number }[] = [
    { pos: [-20.5, -0.1, -13.5], scale: 1.05 },
    { pos: [-20.5, -0.1, -4.5], scale: 0.95 },
    { pos: [-20.5, -0.1, 4.5], scale: 1.1 },
    { pos: [-16, -0.1, 16.5], scale: 1.0 },
    { pos: [-7, -0.1, 16.5], scale: 1.15 },
    { pos: [7, -0.1, 16.5], scale: 1.05 },
    { pos: [16, -0.1, 16.5], scale: 1.1 },
    { pos: [23.5, -0.1, -11.5], scale: 1.0 },
    { pos: [23.5, -0.1, 8.5], scale: 1.15 },
    { pos: [-10, -0.1, -15.5], scale: 0.95 },
    { pos: [10, -0.1, -15.5], scale: 1.05 },
  ];

  return (
    <group position={[0, -0.02, 0]}>
      {/* Main Campus Concrete Plinth / Foundation Podium */}
      <CADBox
        position={[0, -0.12, 0]}
        size={[36.4, 0.22, 21.4]}
        color="#07264d"
        realisticColor="#334155"
        roughness={0.85}
        metalness={0.1}
        fillOpacity={0.18}
      />

      {/* Secondary Paved Apron around building */}
      <CADBox
        position={[0, -0.15, 0]}
        size={[40, 0.08, 25]}
        color="#07264d"
        realisticColor="#263344"
        roughness={0.9}
        metalness={0.05}
        fillOpacity={0.08}
      />

      {/* Landscaped Green Lawn Quadrants */}
      {/* North Lawn */}
      <CADBox
        position={[0, -0.13, -15.5]}
        size={[44, 0.06, 6.2]}
        color="#0B3B75"
        realisticColor="#1f4d3a"
        roughness={0.95}
        metalness={0.0}
        fillOpacity={0.06}
        hideEdgesInRealistic
      />
      {/* West Lawn */}
      <CADBox
        position={[-20.8, -0.13, -1.5]}
        size={[4.4, 0.06, 19.5]}
        color="#0B3B75"
        realisticColor="#1f4d3a"
        roughness={0.95}
        metalness={0.0}
        fillOpacity={0.06}
        hideEdgesInRealistic
      />
      {/* East Academic Courtyard */}
      <CADBox
        position={[22.2, -0.13, -1.5]}
        size={[6.4, 0.06, 19.5]}
        color="#0B3B75"
        realisticColor="#1f4d3a"
        roughness={0.95}
        metalness={0.0}
        fillOpacity={0.06}
        hideEdgesInRealistic
      />

      {/* East Main Lobby Plaza & Approach Walkway (connects to Stair/Elevator Core at x=15.5) */}
      <CADBox
        position={[20.8, -0.1, 0]}
        size={[8.2, 0.1, 6.4]}
        color="#0B3B75"
        realisticColor="#475569"
        roughness={0.8}
        fillOpacity={0.14}
      />
      {/* Stepped entrance stairs leading up to East Lobby */}
      {[0, 1, 2].map((step) => (
        <CADBox
          key={`step-${step}`}
          position={[18.5 + step * 0.45, -0.02 - step * 0.04, 0]}
          size={[0.45, 0.08, 4.4]}
          realisticColor="#64748b"
          roughness={0.75}
          hideEdgesInRealistic
        />
      ))}

      {/* East Courtyard Outdoor Study Benches */}
      {[-6.5, 6.5].map((z, idx) => (
        <group key={`bench-${idx}`} position={[21.5, 0.15, z]}>
          <CADBox size={[2.2, 0.1, 0.65]} realisticColor="#92400e" roughness={0.7} />
          <CADBox position={[-0.85, -0.18, 0]} size={[0.15, 0.3, 0.55]} realisticColor="#334155" />
          <CADBox position={[0.85, -0.18, 0]} size={[0.15, 0.3, 0.55]} realisticColor="#334155" />
        </group>
      ))}

      {/* Campus Entrance Pylon Totem */}
      <group position={[23.5, 1.3, 4.4]}>
        <CADBox
          size={[0.35, 2.8, 1.3]}
          realisticColor="#1e293b"
          metalness={0.6}
          roughness={0.35}
        />
        <CADBox
          position={[0.19, 0.6, 0]}
          size={[0.04, 0.85, 1.05]}
          realisticColor="#0ea5e9"
          emissive={isBlueprint ? '#000000' : '#0284c7'}
          emissiveIntensity={isBlueprint ? 0 : 0.7}
          hideEdgesInRealistic
        />
      </group>

      {/* South EV Transit Roadway */}
      <CADBox
        position={[0, -0.14, 12.6]}
        size={[56, 0.06, 5.4]}
        color="#07264d"
        realisticColor="#1e242c"
        roughness={0.92}
        metalness={0.05}
        fillOpacity={0.14}
      />
      {/* Road Edge Curbs */}
      <CADBox
        position={[0, -0.09, 9.85]}
        size={[56, 0.12, 0.25]}
        realisticColor="#64748b"
        hideEdgesInRealistic
      />
      <CADBox
        position={[0, -0.09, 15.35]}
        size={[56, 0.12, 0.25]}
        realisticColor="#64748b"
        hideEdgesInRealistic
      />
      {/* Dashed Road Centerline Markings */}
      {[-22, -17, -12, -7, -2, 3, 8, 13, 18, 23].map((x, i) => (
        <CADBox
          key={`dash-${i}`}
          position={[x, -0.1, 12.6]}
          size={[2.4, 0.02, 0.14]}
          realisticColor="#e2e8f0"
          fillOpacity={0.6}
          hideEdgesInRealistic
        />
      ))}
      {/* South Boulevard Pedestrian Sidewalk */}
      <CADBox
        position={[0, -0.12, 16.8]}
        size={[56, 0.08, 2.6]}
        realisticColor="#3b495b"
        roughness={0.85}
        fillOpacity={0.08}
      />

      {/* External Grid Intake Pad (West side feeding SUB-01) */}
      <group position={[-19.2, 0.45, -4.5]}>
        <CADBox position={[0, -0.5, 0]} size={[2.6, 0.15, 3.6]} realisticColor="#475569" />
        <CADBox size={[1.8, 1.0, 2.2]} realisticColor="#334155" metalness={0.65} />
        <CADCylinder position={[-0.4, 0.7, 0]} args={[0.12, 0.14, 0.45, 10]} realisticColor="#7dd3fc" />
        <CADCylinder position={[0.4, 0.7, 0]} args={[0.12, 0.14, 0.45, 10]} realisticColor="#7dd3fc" />
      </group>

      {/* Architectural Trees */}
      {treePositions.map((t, idx) => (
        <ArchitecturalTree key={`tree-${idx}`} position={t.pos} scale={t.scale} />
      ))}

      {/* Streetlights along South Transit Boulevard & East Plaza */}
      {[-18, -9, 0, 9, 18].map((x, idx) => (
        <StreetLight key={`lamp-s-${idx}`} position={[x, -0.1, 15.7]} rotationY={Math.PI / 2} />
      ))}
      <StreetLight position={[22.2, -0.1, -3.5]} rotationY={Math.PI} />
      <StreetLight position={[22.2, -0.1, 3.5]} rotationY={Math.PI} />

      {/* Ground North Compass Rose (West-South corner) */}
      <group position={[-25, -0.08, 17.5]}>
        <CADCylinder args={[1.4, 1.4, 0.03, 24]} realisticColor="#334155" fillOpacity={0.2} />
        <CADBox position={[0, 0.03, -0.7]} size={[0.14, 0.04, 1.3]} realisticColor="#38bdf8" />
        <CADBox position={[0, 0.03, 0.6]} size={[0.08, 0.04, 1.0]} realisticColor="#94a3b8" />
        <CADBox position={[0, 0.03, 0]} size={[2.2, 0.04, 0.08]} realisticColor="#94a3b8" />
      </group>
    </group>
  );
};

