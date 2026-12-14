import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CONDUITS } from '../data/campusData';
import { useSceneTheme } from '../context/SceneThemeContext';
import { CADBox } from './CADBox';

interface ConduitSystemProps {
  explodedDistance: number;
  selectedLayerId: string;
  showPower: boolean;
  showData: boolean;
  showHvac: boolean;
  showPulses: boolean;
  powerCutRoomIds: Set<string>;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);

export const ConduitSystem: React.FC<ConduitSystemProps> = ({
  explodedDistance,
  showPower,
  showData,
  showHvac,
  showPulses,
  powerCutRoomIds,
}) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  // Shared unit geometries (scaled per segment to avoid reallocating on slider drag)
  const unitCylinder = useMemo(() => new THREE.CylinderGeometry(1, 1, 1, 10), []);
  const unitSphere = useMemo(() => new THREE.SphereGeometry(1, 10, 10), []);

  useEffect(() => {
    return () => {
      unitCylinder.dispose();
      unitSphere.dispose();
    };
  }, [unitCylinder, unitSphere]);

  const mapPointToExploded = (point: [number, number, number]): THREE.Vector3 => {
    const [x, y, z] = point;
    let adjustedY = y;
    if (y > 9.0) {
      adjustedY = y + explodedDistance * 3;
    } else if (y > 5.0) {
      adjustedY = y + explodedDistance * 2;
    } else if (y > 2.0) {
      adjustedY = y + explodedDistance * 1;
    }
    return new THREE.Vector3(x, adjustedY, z);
  };

  const activeConduits = useMemo(() => {
    return CONDUITS.filter((conduit) => {
      if (conduit.type === 'POWER' && !showPower) return false;
      if (conduit.type === 'DATA' && !showData) return false;
      if (conduit.type === 'HVAC' && !showHvac) return false;
      return true;
    });
  }, [showPower, showData, showHvac]);

  const conduitPaths = useMemo(() => {
    return activeConduits.map((conduit) => {
      const vecPoints = conduit.points.map((p) => mapPointToExploded(p));
      const curvePath = new THREE.CurvePath<THREE.Vector3>();
      const segments: {
        mid: THREE.Vector3;
        quat: THREE.Quaternion;
        len: number;
      }[] = [];

      for (let i = 0; i < vecPoints.length - 1; i++) {
        const a = vecPoints[i];
        const b = vecPoints[i + 1];
        const diff = b.clone().sub(a);
        const len = diff.length();
        if (len > 0.001) {
          curvePath.add(new THREE.LineCurve3(a, b));
          const mid = a.clone().add(b).multiplyScalar(0.5);
          const quat = new THREE.Quaternion().setFromUnitVectors(UP_AXIS, diff.normalize());
          segments.push({ mid, quat, len });
        }
      }

      const isCut =
        powerCutRoomIds.has(conduit.targetRoomId) ||
        (conduit.sourceRoomId === 'SUB-01' && powerCutRoomIds.has('SUB-01'));

      const radius = conduit.type === 'HVAC' ? 0.095 : conduit.type === 'POWER' ? 0.068 : 0.048;

      const color = isCut
        ? '#475569'
        : isBlueprint
          ? conduit.type === 'DATA'
            ? '#7dd3fc'
            : conduit.type === 'HVAC'
              ? '#5eead4'
              : '#ffffff'
          : conduit.type === 'DATA'
            ? '#38bdf8'
            : conduit.type === 'HVAC'
              ? '#2dd4bf'
              : '#f59e0b';

      const pulseColor = isBlueprint
        ? '#ffffff'
        : conduit.type === 'DATA'
          ? '#bae6fd'
          : conduit.type === 'HVAC'
            ? '#99f6e4'
            : '#fef08a';

      return {
        conduit,
        curvePath,
        vecPoints,
        segments,
        isCut,
        radius,
        color,
        pulseColor,
      };
    });
  }, [activeConduits, explodedDistance, powerCutRoomIds, isBlueprint]);

  const particlesGroupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!particlesGroupRef.current || !showPulses) return;

    const t = clock.getElapsedTime();
    const children = particlesGroupRef.current.children;
    let childIdx = 0;

    conduitPaths.forEach((pathObj, pathIdx) => {
      if (pathObj.isCut || pathObj.curvePath.curves.length === 0) {
        for (let p = 0; p < 2; p++) {
          if (children[childIdx]) children[childIdx].visible = false;
          childIdx++;
        }
        return;
      }

      const speed =
        pathObj.conduit.type === 'DATA' ? 0.34 : pathObj.conduit.type === 'HVAC' ? 0.16 : 0.22;

      for (let p = 0; p < 2; p++) {
        const mesh = children[childIdx];
        if (mesh) {
          mesh.visible = true;
          const progress = (t * speed + p * 0.5 + pathIdx * 0.13) % 1;
          const pos = pathObj.curvePath.getPointAt(progress);
          mesh.position.copy(pos);
        }
        childIdx++;
      }
    });
  });

  const riserHeight = 11.4 + explodedDistance * 3;

  return (
    <group>
      {/* Volumetric 3D Conduit Pipes & Elbow Fittings */}
      {conduitPaths.map(({ conduit, vecPoints, segments, radius, color, isCut }) => (
        <group key={conduit.id}>
          {segments.map((seg, sIdx) => (
            <mesh
              key={`seg-${sIdx}`}
              geometry={unitCylinder}
              position={seg.mid}
              quaternion={seg.quat}
              scale={[radius, seg.len, radius]}
            >
              {isBlueprint ? (
                <meshBasicMaterial color={color} transparent opacity={isCut ? 0.25 : 0.85} />
              ) : (
                <meshStandardMaterial
                  color={color}
                  roughness={0.3}
                  metalness={0.65}
                  emissive={isCut ? '#000000' : color}
                  emissiveIntensity={isCut ? 0 : 0.22}
                  transparent={isCut}
                  opacity={isCut ? 0.3 : 1}
                />
              )}
            </mesh>
          ))}

          {vecPoints.slice(1, -1).map((pt, jIdx) => (
            <mesh
              key={`joint-${jIdx}`}
              geometry={unitSphere}
              position={pt}
              scale={[radius * 1.25, radius * 1.25, radius * 1.25]}
            >
              {isBlueprint ? (
                <meshBasicMaterial color={color} transparent opacity={isCut ? 0.25 : 0.9} />
              ) : (
                <meshStandardMaterial color={color} roughness={0.3} metalness={0.7} />
              )}
            </mesh>
          ))}
        </group>
      ))}

      {/* Vertical MEP Riser Shaft Enclosures (Power A, Clean/Fiber B, HVAC C) */}
      <CADBox
        position={[-4.5, riserHeight / 2, 0]}
        size={[0.9, riserHeight, 0.9]}
        realisticColor="#f59e0b"
        realisticOpacity={0.08}
        fillOpacity={0.06}
        castShadow={false}
      />
      <CADBox
        position={[4.6, riserHeight / 2, -0.15]}
        size={[1.05, riserHeight, 1.05]}
        realisticColor="#38bdf8"
        realisticOpacity={0.08}
        fillOpacity={0.06}
        castShadow={false}
      />
      {showHvac && (
        <CADBox
          position={[-5.2, riserHeight / 2, 0.5]}
          size={[0.65, riserHeight, 0.65]}
          realisticColor="#2dd4bf"
          realisticOpacity={0.08}
          fillOpacity={0.06}
          castShadow={false}
        />
      )}

      {/* Animated Energy / Data / Chilled-Water Pulse Capsules */}
      {showPulses && (
        <group ref={particlesGroupRef}>
          {conduitPaths.flatMap((pathObj, pIdx) =>
            [0, 1].map((pulseIdx) => (
              <mesh
                key={`pulse-${pathObj.conduit.id}-${pIdx}-${pulseIdx}`}
                geometry={unitSphere}
                scale={[pathObj.radius * 1.9, pathObj.radius * 1.9, pathObj.radius * 1.9]}
              >
                <meshBasicMaterial color={pathObj.pulseColor} transparent opacity={0.95} />
              </mesh>
            ))
          )}
        </group>
      )}
    </group>
  );
};
