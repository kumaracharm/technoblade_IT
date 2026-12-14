import React, { useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { X } from 'lucide-react';
import { GroundPlane } from './components/GroundPlane';
import { CampusSite } from './components/CampusSite';
import { CampusBuilding } from './components/CampusBuilding';
import { ConduitSystem } from './components/ConduitSystem';
import { CameraController } from './components/CameraController';
import { HeaderBar } from './components/HeaderBar';
import { HUDPanel } from './components/HUDPanel';
import { SceneThemeProvider } from './context/SceneThemeContext';
import { LayerId, MapVisibility, RenderMode, RoomSpec } from './types/blueprint';

export const App: React.FC = () => {
  const [selectedLayerId, setSelectedLayerId] = useState<LayerId>('all');
  const [selectedRoom, setSelectedRoom] = useState<RoomSpec | null>(null);
  const [hoveredRoom, setHoveredRoom] = useState<RoomSpec | null>(null);
  const [explodedDistance, setExplodedDistance] = useState<number>(0);
  const [viewPreset, setViewPreset] = useState<'iso' | 'top' | 'front' | 'side'>('iso');
  const [renderMode, setRenderMode] = useState<RenderMode>('realistic');
  const [resetTrigger, setResetTrigger] = useState<number>(0);
  const [powerCutRoomIds] = useState<Set<string>>(new Set());
  const [visibility, setVisibility] = useState<MapVisibility>({
    power: true,
    data: true,
    hvac: true,
    labels: true,
    site: true,
  });

  const handleToggleVisibility = useCallback((key: keyof MapVisibility) => {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleSelectLayer = useCallback(
    (layerId: LayerId) => {
      setSelectedLayerId(layerId);
      if (selectedRoom && layerId !== 'all' && selectedRoom.layerId !== layerId) {
        setSelectedRoom(null);
      }
    },
    [selectedRoom]
  );

  const handleSelectRoom = useCallback((room: RoomSpec) => {
    setSelectedRoom(room);
    setSelectedLayerId(room.layerId);
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedLayerId('all');
    setSelectedRoom(null);
    setHoveredRoom(null);
    setExplodedDistance(0);
    setViewPreset('iso');
    setResetTrigger((prev) => prev + 1);
  }, []);

  const activeCalloutRoom = selectedRoom || hoveredRoom;
  const isBlueprint = renderMode === 'blueprint';

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden select-none transition-colors duration-300 ${
        isBlueprint ? 'bg-[#0B3B75] blueprint-grid-bg' : 'bg-[#0f1b2d]'
      }`}
    >
      {/* Floating Top-Right View & Render Style Controls */}
      <HeaderBar
        onResetView={handleResetView}
        viewPreset={viewPreset}
        onChangeViewPreset={setViewPreset}
        renderMode={renderMode}
        onChangeRenderMode={setRenderMode}
      />

      {/* Floating Compact Left Layer & 3D Overlay Selector */}
      <HUDPanel
        selectedLayerId={selectedLayerId}
        onSelectLayer={handleSelectLayer}
        explodedDistance={explodedDistance}
        onExplodedChange={setExplodedDistance}
        visibility={visibility}
        onToggleVisibility={handleToggleVisibility}
      />

      {/* Minimalist Bottom-Center Architectural Room Callout Pill */}
      {activeCalloutRoom && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-auto max-w-[92vw]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3.5 py-2 border border-white/30 bg-[#07264d]/90 backdrop-blur-md text-[10px] font-mono text-white shadow-lg">
            <span className="px-1.5 py-0.5 bg-sky-400 text-[#07182c] font-bold">
              {activeCalloutRoom.code}
            </span>
            <span className="font-semibold text-white">{activeCalloutRoom.name}</span>
            <span className="text-white/40 hidden sm:inline">•</span>
            <span className="text-white/70 hidden sm:inline">
              {activeCalloutRoom.dimensions.width}m × {activeCalloutRoom.dimensions.depth}m
            </span>
            {selectedRoom && (
              <>
                <span className="text-white/40 hidden md:inline">•</span>
                <span className="text-sky-300 hidden md:inline">
                  Items: {selectedRoom.equipment.join(' | ')}
                </span>
                <button
                  onClick={() => setSelectedRoom(null)}
                  className="ml-2 px-2 py-0.5 text-white bg-white/15 hover:bg-white/25 border border-white/35 flex items-center space-x-1"
                  title="Back to Full Campus"
                >
                  <X className="w-3 h-3" />
                  <span>Back to Campus</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen 3D Three.js Viewport */}
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [32, 23, 36], fov: 44, near: 0.1, far: 500 }}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        onPointerMissed={() => {
          setSelectedRoom(null);
        }}
      >
        <SceneThemeProvider renderMode={renderMode} showLabels={visibility.labels}>
          {!isBlueprint && <color attach="background" args={['#0f1b2d']} />}
          {!isBlueprint && <fog attach="fog" args={['#0f1b2d', 62, 135]} />}

          {/* Lighting Setup */}
          {isBlueprint ? (
            <>
              <ambientLight intensity={1.2} />
              <directionalLight position={[20, 40, 20]} intensity={0.4} />
            </>
          ) : (
            <>
              <ambientLight intensity={0.45} />
              <hemisphereLight args={['#bae6fd', '#1e293b', 0.65]} />
              <directionalLight
                position={[28, 42, 24]}
                intensity={1.35}
                castShadow
                shadow-mapSize-width={1024}
                shadow-mapSize-height={1024}
                shadow-camera-near={5}
                shadow-camera-far={120}
                shadow-camera-left={-36}
                shadow-camera-right={36}
                shadow-camera-top={36}
                shadow-camera-bottom={-36}
                shadow-bias={-0.0004}
              />
              <directionalLight position={[-25, 18, -22]} intensity={0.45} color="#7dd3fc" />
            </>
          )}

          {/* Orbit Controls */}
          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.06}
            minDistance={6}
            maxDistance={125}
            maxPolarAngle={Math.PI / 2.04}
          />

          {/* Smooth Camera Lerp Controller */}
          <CameraController
            selectedRoom={selectedRoom}
            selectedLayerId={selectedLayerId}
            explodedDistance={explodedDistance}
            resetTrigger={resetTrigger}
            viewPreset={viewPreset}
          />

          {/* Ground Plane & Architectural Grid */}
          {!selectedRoom && selectedLayerId === 'all' && <GroundPlane />}

          {/* Realistic Surrounding Campus Site (Roads, Plaza, Trees, Streetlights) */}
          {!selectedRoom && selectedLayerId === 'all' && <CampusSite visible={visibility.site} />}

          {/* Campus 4-Storey Multi-Layer Building */}
          <CampusBuilding
            explodedDistance={explodedDistance}
            selectedLayerId={selectedLayerId}
            selectedRoom={selectedRoom}
            onSelectRoom={handleSelectRoom}
            onHoverRoom={setHoveredRoom}
            powerCutRoomIds={powerCutRoomIds}
          />

          {/* Volumetric 3D Power, Fiber Data & HVAC Conduit Pipes */}
          {!selectedRoom && selectedLayerId === 'all' && (
            <ConduitSystem
              explodedDistance={explodedDistance}
              selectedLayerId={selectedLayerId}
              showPower={visibility.power}
              showData={visibility.data}
              showHvac={visibility.hvac}
              showPulses={true}
              powerCutRoomIds={powerCutRoomIds}
            />
          )}
        </SceneThemeProvider>
      </Canvas>
    </div>
  );
};

export default App;
