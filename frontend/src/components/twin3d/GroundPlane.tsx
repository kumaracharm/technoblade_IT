import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useSceneTheme } from './context/SceneThemeContext';

export const GroundPlane: React.FC = () => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  const gridHelper = useMemo(() => {
    const gh = new THREE.GridHelper(90, 90, 0xffffff, 0xffffff);
    const mat = gh.material as THREE.LineBasicMaterial;
    mat.transparent = true;
    mat.opacity = 0.08;
    return gh;
  }, []);

  const majorGrid = useMemo(() => {
    const gh = new THREE.GridHelper(90, 18, 0xffffff, 0xffffff);
    const mat = gh.material as THREE.LineBasicMaterial;
    mat.transparent = true;
    mat.opacity = 0.16;
    return gh;
  }, []);

  const blueprintRings = useMemo(() => {
    const group = new THREE.Group();
    const radii = [14, 24, 34];
    radii.forEach((r) => {
      const circleGeom = new THREE.BufferGeometry();
      const points: THREE.Vector3[] = [];
      const segments = 72;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(theta) * r, 0.01, Math.sin(theta) * r));
      }
      circleGeom.setFromPoints(points);
      group.add(
        new THREE.Line(
          circleGeom,
          new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 })
        )
      );
    });

    const boundaryPoints = [
      new THREE.Vector3(-28, 0.02, -20),
      new THREE.Vector3(28, 0.02, -20),
      new THREE.Vector3(28, 0.02, 20),
      new THREE.Vector3(-28, 0.02, 20),
      new THREE.Vector3(-28, 0.02, -20),
    ];
    const boundaryGeom = new THREE.BufferGeometry().setFromPoints(boundaryPoints);
    group.add(
      new THREE.Line(
        boundaryGeom,
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })
      )
    );

    return group;
  }, []);

  return (
    <group position={[0, -0.02, 0]}>
      {/* Base terrain / blueprint surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        {isBlueprint ? (
          <meshBasicMaterial color="#07264d" depthWrite={false} />
        ) : (
          <meshStandardMaterial color="#182635" roughness={0.95} metalness={0.05} />
        )}
      </mesh>

      {/* Architectural CAD grids */}
      <primitive object={gridHelper} position={[0, -0.14, 0]} />
      <primitive object={majorGrid} position={[0, -0.13, 0]} />
      {isBlueprint && <primitive object={blueprintRings} position={[0, -0.12, 0]} />}
    </group>
  );
};

