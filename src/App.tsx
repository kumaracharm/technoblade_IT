import React, { useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { GroundPlane } from './components/GroundPlane';
import { CampusBuilding } from './components/CampusBuilding';
import { ConduitSystem } from './components/ConduitSystem';
import { CameraController } from './components/CameraController';
import { HeaderBar } from './components/HeaderBar';
import { HUDPanel } from './components/HUDPanel';
import { LayerId, RoomSpec } from './types/blueprint';

export const App: React.FC = () => {
  // State
  const [selectedLayerId, setSelectedLayerId] = useState<LayerId>('all');
  const [selectedRoom, setSelectedRoom] = useState<RoomSpec | null>(null);
  const [explodedDistance, setExplodedDistance] = useState<number>(0);
  const [viewPreset, setViewPreset] = useState<'iso' | 'top' | 'front' | 'side'>('iso');
  const [resetTrigger, setResetTrigger] = useState<number>(0);
  const [powerCutRoomIds] = useState<Set<string>>(new Set());

  // Handle Layer Selection
  const handleSelectLayer = useCallback((layerId: LayerId) => {
    setSelectedLayerId(layerId);
    if (selectedRoom && layerId !== 'all' && selectedRoom.layerId !== layerId) {
      setSelectedRoom(null);
    }
  }, [selectedRoom]);

  // Handle Room Selection (zooms in and highlights wireframe without opening large side panel)
  const handleSelectRoom = useCallback((room: RoomSpec) => {
    setSelectedRoom(room);
    setSelectedLayerId(room.layerId);
  }, []);

  // Handle Reset View
  const handleResetView = useCallback(() => {
    setSelectedLayerId('all');
    setSelectedRoom(null);
    setExplodedDistance(0);
    setViewPreset('iso');
    setResetTrigger(prev => prev + 1);
  }, []);

  return (
    <div className="relative w-screen h-screen bg-[#0B3B75] overflow-hidden select-none blueprint-grid-bg">
      {/* Floating Top-Right View Controls Only */}
      <HeaderBar
        onResetView={handleResetView}
        viewPreset={viewPreset}
        onChangeViewPreset={setViewPreset}
      />

      {/* Floating Compact Left Layer Selector */}
      <HUDPanel
        selectedLayerId={selectedLayerId}
        onSelectLayer={handleSelectLayer}
        explodedDistance={explodedDistance}
        onExplodedChange={setExplodedDistance}
      />

      {/* Full-Screen 3D Three.js Viewport */}
      <Canvas
        camera={{ position: [28, 24, 32], fov: 45, near: 0.1, far: 500 }}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        onPointerMissed={() => {
          setSelectedRoom(null);
        }}
      >
        {/* Crisp Blueprint Lighting */}
        <ambientLight intensity={1.2} />
        <directionalLight position={[20, 40, 20]} intensity={0.4} />

        {/* Orbit Controls */}
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.06}
          minDistance={6}
          maxDistance={120}
          maxPolarAngle={Math.PI / 2.05} // Prevent going below ground
        />

        {/* Smooth Camera Lerp Controller */}
        <CameraController
          selectedRoom={selectedRoom}
          selectedLayerId={selectedLayerId}
          explodedDistance={explodedDistance}
          resetTrigger={resetTrigger}
          viewPreset={viewPreset}
        />

        {/* Ground Plane with CAD Architectural Grid & Dimensions */}
        <GroundPlane />

        {/* Campus 4-Storey Multi-Layer Building */}
        <CampusBuilding
          explodedDistance={explodedDistance}
          selectedLayerId={selectedLayerId}
          selectedRoom={selectedRoom}
          onSelectRoom={handleSelectRoom}
          powerCutRoomIds={powerCutRoomIds}
        />

        {/* Animated Current / Data Conduit Bus Lines & Pulses */}
        <ConduitSystem
          explodedDistance={explodedDistance}
          selectedLayerId={selectedLayerId}
          showPower={true}
          showData={true}
          showPulses={true}
          powerCutRoomIds={powerCutRoomIds}
        />
      </Canvas>
    </div>
  );
};

export default App;
