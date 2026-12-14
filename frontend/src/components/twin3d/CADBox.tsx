import React from 'react';
import * as THREE from 'three';
import { useSceneTheme } from './context/SceneThemeContext';

// Shared unit geometries across all CADBox instances (eliminates hundreds of buffer allocations)
const UNIT_BOX_GEOMETRY = new THREE.BoxGeometry(1, 1, 1);
const UNIT_BOX_EDGES = new THREE.EdgesGeometry(UNIT_BOX_GEOMETRY);

export interface CADBoxProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  size: [number, number, number];
  color?: string;
  realisticColor?: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  fillOpacity?: number;
  realisticOpacity?: number;
  lineColor?: string;
  lineWidth?: number;
  isHighlighted?: boolean;
  isHovered?: boolean;
  isDimmed?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  hideEdgesInRealistic?: boolean;
  showEdgesInRealistic?: boolean;
  onClick?: (e: any) => void;
  onPointerOver?: (e: any) => void;
  onPointerOut?: (e: any) => void;
  renderOrder?: number;
  children?: React.ReactNode;
}

export const CADBox: React.FC<CADBoxProps> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  size,
  color = '#0B3B75',
  realisticColor,
  roughness = 0.55,
  metalness = 0.15,
  emissive = '#000000',
  emissiveIntensity = 0,
  fillOpacity = 0.12,
  realisticOpacity = 1,
  lineColor = '#FFFFFF',
  isHighlighted = false,
  isHovered = false,
  isDimmed = false,
  castShadow = false,
  receiveShadow = false,
  showEdgesInRealistic = false,
  onClick,
  onPointerOver,
  onPointerOut,
  renderOrder = 0,
  children,
}) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';
  const [w, h, d] = size;

  const effectiveBlueprintOpacity = isDimmed ? 0.03 : isHighlighted ? 0.28 : isHovered ? 0.2 : fillOpacity;
  const effectiveRealisticOpacity = isDimmed
    ? Math.min(realisticOpacity, 0.14)
    : realisticOpacity;
  const isTransparentRealistic = effectiveRealisticOpacity < 0.99 || isDimmed;

  const shouldRenderEdges = isBlueprint || isHighlighted || isHovered || showEdgesInRealistic;
  const lineOpacity = isBlueprint
    ? isDimmed
      ? 0.15
      : isHighlighted
        ? 1.0
        : isHovered
          ? 0.95
          : 0.85
    : isHighlighted
      ? 0.95
      : isHovered
        ? 0.7
        : isDimmed
          ? 0.06
          : 0.2;

  const resolvedRealisticColor = isHighlighted
    ? '#38bdf8'
    : realisticColor ?? (color === '#0B3B75' ? '#cbd5e1' : color);

  return (
    <group position={position} rotation={rotation}>
      <mesh
        geometry={UNIT_BOX_GEOMETRY}
        scale={[w, h, d]}
        onClick={onClick}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
        renderOrder={renderOrder}
        castShadow={!isBlueprint && castShadow && !isTransparentRealistic}
        receiveShadow={!isBlueprint && receiveShadow}
      >
        {isBlueprint ? (
          <meshBasicMaterial
            color={isHighlighted ? '#135aa6' : color}
            transparent
            opacity={effectiveBlueprintOpacity}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        ) : (
          <meshStandardMaterial
            color={resolvedRealisticColor}
            roughness={roughness}
            metalness={metalness}
            emissive={isHighlighted ? '#0284c7' : isHovered ? '#0ea5e9' : emissive}
            emissiveIntensity={isHighlighted ? 0.28 : isHovered ? 0.12 : emissiveIntensity}
            transparent={isTransparentRealistic}
            opacity={effectiveRealisticOpacity}
            depthWrite={!isTransparentRealistic}
            side={isTransparentRealistic ? THREE.DoubleSide : THREE.FrontSide}
          />
        )}
      </mesh>

      {shouldRenderEdges && (
        <lineSegments geometry={UNIT_BOX_EDGES} scale={[w, h, d]} renderOrder={renderOrder + 1}>
          <lineBasicMaterial
            color={isBlueprint ? lineColor : isHighlighted ? '#7dd3fc' : isHovered ? '#bae6fd' : '#e2e8f0'}
            transparent
            opacity={lineOpacity}
          />
        </lineSegments>
      )}

      {children}
    </group>
  );
};

