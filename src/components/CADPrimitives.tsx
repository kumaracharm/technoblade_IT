import React, { useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useSceneTheme } from '../context/SceneThemeContext';

const UNIT_SPHERE_GEOMETRY = new THREE.SphereGeometry(1, 10, 10);

interface CADCylinderProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  args: [number, number, number, number?];
  color?: string;
  realisticColor?: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  fillOpacity?: number;
  realisticOpacity?: number;
  isDimmed?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  hideEdgesInRealistic?: boolean;
  children?: React.ReactNode;
}

export const CADCylinder: React.FC<CADCylinderProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  args,
  color = '#0B3B75',
  realisticColor = '#94a3b8',
  roughness = 0.4,
  metalness = 0.5,
  emissive = '#000000',
  emissiveIntensity = 0,
  fillOpacity = 0.18,
  realisticOpacity = 1,
  isDimmed = false,
  castShadow = false,
  receiveShadow = false,
  hideEdgesInRealistic = true,
  children,
}) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';
  const [rt, rb, h, seg = 12] = args;

  const geometry = useMemo(() => new THREE.CylinderGeometry(rt, rb, h, seg), [rt, rb, h, seg]);
  const edgesGeometry = useMemo(
    () => (isBlueprint || !hideEdgesInRealistic ? new THREE.EdgesGeometry(geometry, 24) : null),
    [geometry, isBlueprint, hideEdgesInRealistic]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      edgesGeometry?.dispose();
    };
  }, [geometry, edgesGeometry]);

  const isTransparent = !isBlueprint && (realisticOpacity < 0.99 || isDimmed);

  return (
    <group position={position} rotation={rotation}>
      <mesh
        geometry={geometry}
        castShadow={!isBlueprint && castShadow && !isTransparent}
        receiveShadow={!isBlueprint && receiveShadow}
      >
        {isBlueprint ? (
          <meshBasicMaterial
            color={color}
            transparent
            opacity={isDimmed ? 0.04 : fillOpacity}
            depthWrite={false}
          />
        ) : (
          <meshStandardMaterial
            color={realisticColor}
            roughness={roughness}
            metalness={metalness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            transparent={isTransparent}
            opacity={isDimmed ? 0.14 : realisticOpacity}
            depthWrite={!isTransparent}
          />
        )}
      </mesh>
      {edgesGeometry && (
        <lineSegments geometry={edgesGeometry}>
          <lineBasicMaterial
            color="#FFFFFF"
            transparent
            opacity={isBlueprint ? (isDimmed ? 0.12 : 0.75) : isDimmed ? 0.05 : 0.22}
          />
        </lineSegments>
      )}
      {children}
    </group>
  );
};

interface CADSphereProps {
  position?: [number, number, number];
  radius: number;
  segments?: number;
  color?: string;
  realisticColor?: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  isDimmed?: boolean;
}

export const CADSphere: React.FC<CADSphereProps> = ({
  position = [0, 0, 0],
  radius,
  color = '#0B3B75',
  realisticColor = '#e2e8f0',
  roughness = 0.2,
  metalness = 0.85,
  emissive = '#000000',
  emissiveIntensity = 0,
  isDimmed = false,
}) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <mesh position={position} geometry={UNIT_SPHERE_GEOMETRY} scale={[radius, radius, radius]}>
      {isBlueprint ? (
        <meshBasicMaterial
          color={color}
          wireframe
          transparent
          opacity={isDimmed ? 0.12 : 0.75}
        />
      ) : (
        <meshStandardMaterial
          color={realisticColor}
          roughness={roughness}
          metalness={metalness}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
          transparent={isDimmed}
          opacity={isDimmed ? 0.15 : 1}
        />
      )}
    </mesh>
  );
};

interface CADTorusProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  args: [number, number, number?, number?];
  color?: string;
  realisticColor?: string;
  roughness?: number;
  metalness?: number;
  isDimmed?: boolean;
}

export const CADTorus: React.FC<CADTorusProps> = ({
  position = [0, 0, 0],
  rotation = [Math.PI / 2, 0, 0],
  args,
  color = '#ffffff',
  realisticColor = '#cbd5e1',
  roughness = 0.25,
  metalness = 0.85,
  isDimmed = false,
}) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';
  const [r, tube, rSeg = 8, tSeg = 20] = args;

  const geometry = useMemo(() => new THREE.TorusGeometry(r, tube, rSeg, tSeg), [r, tube, rSeg, tSeg]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <mesh position={position} rotation={rotation} geometry={geometry}>
      {isBlueprint ? (
        <meshBasicMaterial
          color={color}
          wireframe
          transparent
          opacity={isDimmed ? 0.12 : 0.7}
        />
      ) : (
        <meshStandardMaterial
          color={realisticColor}
          roughness={roughness}
          metalness={metalness}
          transparent={isDimmed}
          opacity={isDimmed ? 0.15 : 1}
        />
      )}
    </mesh>
  );
};
