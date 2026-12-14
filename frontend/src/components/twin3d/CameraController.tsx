import React, { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomSpec } from './types/blueprint';
import { LAYERS } from './data/campusData';

interface CameraControllerProps {
  selectedRoom: RoomSpec | null;
  selectedLayerId: string;
  explodedDistance: number;
  resetTrigger: number;
  viewPreset: 'iso' | 'top' | 'front' | 'side';
}

export const CameraController: React.FC<CameraControllerProps> = ({
  selectedRoom,
  selectedLayerId,
  explodedDistance,
  resetTrigger,
  viewPreset,
}) => {
  const { camera, controls } = useThree() as any;

  const targetCameraPos = useRef(new THREE.Vector3(32, 23, 36));
  const targetLookAt = useRef(new THREE.Vector3(1, 4.5, 0));
  const isTransitioning = useRef(true);

  const getFloorElevation = (layerId: string) => {
    switch (layerId) {
      case 'ground':
        return 0;
      case 'floor1':
        return 3.8 + explodedDistance * 1;
      case 'floor2':
        return 7.6 + explodedDistance * 2;
      case 'roof':
        return 11.4 + explodedDistance * 3;
      default:
        return 0;
    }
  };

  // Cancel programmatic lerp immediately if user drags/zooms manually
  useEffect(() => {
    if (!controls?.addEventListener) return;
    const handleStart = () => {
      isTransitioning.current = false;
    };
    controls.addEventListener('start', handleStart);
    return () => {
      controls.removeEventListener('start', handleStart);
    };
  }, [controls]);

  useEffect(() => {
    if (selectedRoom) return;
    isTransitioning.current = true;

    if (selectedLayerId !== 'all') {
      const layer = LAYERS.find((l) => l.id === selectedLayerId);
      const floorY = layer ? getFloorElevation(layer.id) : 0;
      const centerY = floorY + 1.8;

      switch (viewPreset) {
        case 'top':
          targetCameraPos.current.set(0, floorY + 32, 0.01);
          targetLookAt.current.set(0, centerY, 0);
          break;
        case 'front':
          targetCameraPos.current.set(0, centerY + 1.5, 32);
          targetLookAt.current.set(0, centerY, 0);
          break;
        case 'side':
          targetCameraPos.current.set(-36, centerY + 1.5, 0);
          targetLookAt.current.set(0, centerY, 0);
          break;
        case 'iso':
        default:
          targetCameraPos.current.set(25, floorY + 14, 27);
          targetLookAt.current.set(0, centerY, 0);
          break;
      }
      return;
    }

    switch (viewPreset) {
      case 'top':
        targetCameraPos.current.set(0, 48, 0.01);
        targetLookAt.current.set(0, 5, 0);
        break;
      case 'front':
        targetCameraPos.current.set(0, 10, 42);
        targetLookAt.current.set(0, 5.5, 0);
        break;
      case 'side':
        targetCameraPos.current.set(-44, 10, 0);
        targetLookAt.current.set(0, 5.5, 0);
        break;
      case 'iso':
      default:
        targetCameraPos.current.set(32, 23 + explodedDistance * 2, 36);
        targetLookAt.current.set(1, 4.5 + explodedDistance * 1.5, 0);
        break;
    }
  }, [viewPreset, selectedLayerId, selectedRoom, explodedDistance]);

  useEffect(() => {
    if (resetTrigger > 0) {
      isTransitioning.current = true;
      targetCameraPos.current.set(32, 23, 36);
      targetLookAt.current.set(1, 4.5, 0);
    }
  }, [resetTrigger]);

  useEffect(() => {
    if (selectedRoom) {
      isTransitioning.current = true;
      const floorY = getFloorElevation(selectedRoom.layerId);
      const roomWorldCenter = new THREE.Vector3(
        selectedRoom.position[0],
        floorY + selectedRoom.position[1],
        selectedRoom.position[2]
      );

      targetLookAt.current.copy(roomWorldCenter);
      targetCameraPos.current.set(
        roomWorldCenter.x + 6.5,
        roomWorldCenter.y + 5.2,
        roomWorldCenter.z + 9.5
      );
    }
  }, [selectedRoom, explodedDistance]);

  useFrame((_, delta) => {
    if (!isTransitioning.current) return;

    // fast and frame-rate independent: ~90% of the way in 0.15 s even on a slow GPU
    const alpha = 1 - Math.exp(-16 * Math.min(delta, 0.25));
    camera.position.lerp(targetCameraPos.current, alpha);

    if (controls && controls.target) {
      controls.target.lerp(targetLookAt.current, alpha);
      controls.update();
    }

    if (
      camera.position.distanceTo(targetCameraPos.current) < 0.5 &&
      (controls && controls.target ? controls.target.distanceTo(targetLookAt.current) < 0.5 : true)
    ) {
      // snap the last bit instead of easing forever
      camera.position.copy(targetCameraPos.current);
      if (controls && controls.target) { controls.target.copy(targetLookAt.current); controls.update(); }
      isTransitioning.current = false;
    }
  });

  return null;
};

