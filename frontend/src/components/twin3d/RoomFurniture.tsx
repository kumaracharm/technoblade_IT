import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CADBox } from './CADBox';
import { CADCylinder, CADSphere, CADTorus } from './CADPrimitives';
import { useSceneTheme } from './context/SceneThemeContext';
import { ReportContext } from './context/ReportContext';

// Clickable furniture item: only active when the scene was given an onReport handler.
const Obj: React.FC<{ roomId: string; name: string; kind: string; position?: [number, number, number]; children: React.ReactNode }> = ({ roomId, name, kind, position, children }) => {
  const report = React.useContext(ReportContext);
  const [hover, setHover] = React.useState(false);
  if (!report) return <group position={position}>{children}</group>;
  return (
    <group
      position={position}
      scale={hover ? 1.05 : 1}
      onClick={(e) => { e.stopPropagation(); report({ objectName: name, kind, roomId }); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = 'auto'; }}
    >
      {children}
    </group>
  );
};

interface FurnitureProps {
  roomId: string;
  isDimmed?: boolean;
}

export const RoomFurniture: React.FC<FurnitureProps> = ({ roomId, isDimmed }) => {
  switch (roomId) {
    case 'CR-101':
    case 'CR-102':
    case 'CR-103':
    case 'CR-104':
      return <ClassroomInterior roomId={roomId} isDimmed={isDimmed} isComputerLab={roomId === 'CR-103' || roomId === 'CR-104'} />;
    case 'SUB-01':
      return <SubstationInterior isDimmed={isDimmed} />;
    case 'UPS-01':
      return <UPSInterior isDimmed={isDimmed} />;
    case 'SRV-01':
      return <ServerRoomInterior isDimmed={isDimmed} />;
    case 'BUS-01':
      return <BusBayInterior isDimmed={isDimmed} />;
    case 'VLSI-201':
      return <VLSILabInterior isDimmed={isDimmed} />;
    case 'ROB-202':
      return <RoboticsLabInterior isDimmed={isDimmed} />;
    case 'HV-203':
      return <HighVoltageLabInterior isDimmed={isDimmed} />;
    case 'SEM-204':
      return <SeminarHallInterior isDimmed={isDimmed} />;
    case 'AIML-205':
      return <AIMLLabInterior isDimmed={isDimmed} />;
    case 'ADM-301':
      return <DeanOfficeInterior isDimmed={isDimmed} />;
    case 'CTR-302':
      return <ControlRoomInterior isDimmed={isDimmed} />;
    case 'RF-303':
      return <RooftopArrayInterior isDimmed={isDimmed} />;
    default:
      return null;
  }
};

// --- CLASSROOM INTERIOR ---
const ClassroomInterior: React.FC<{ roomId: string; isDimmed?: boolean; isComputerLab?: boolean }> = ({
  roomId,
  isDimmed,
  isComputerLab,
}) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';
  const rows = [-1.8, 0.2, 2.2];
  const cols = [-2.8, 0, 2.8];

  return (
    <group>
      {/* Raised Instructor Platform */}
      <CADBox
        position={[0, -1.45, -2.5]}
        size={[5.4, 0.16, 1.8]}
        realisticColor="#475569"
        isDimmed={isDimmed}
        hideEdgesInRealistic
      />
      <Obj roomId={roomId} name="Podium PC" kind="pc">
{/* Instructor Smart Podium */}
      <CADBox
        position={[-1.4, -0.9, -2.35]}
        size={[1.4, 0.95, 0.72]}
        realisticColor="#334155"
        metalness={0.3}
        isDimmed={isDimmed}
      />
      <CADBox
        position={[-1.4, -0.25, -2.35]}
        size={[0.65, 0.38, 0.06]}
        realisticColor="#0ea5e9"
        emissive={isBlueprint ? '#000000' : '#0284c7'}
        emissiveIntensity={isBlueprint ? 0 : 0.45}
        isDimmed={isDimmed}
        hideEdgesInRealistic
      />

      </Obj>
      <Obj roomId={roomId} name="Smartboard" kind="smartboard">
{/* Interactive Smartboard / Display Wall */}
      <CADBox
        position={[0, 0.25, -3.45]}
        size={[4.8, 1.75, 0.1]}
        realisticColor="#1e293b"
        isDimmed={isDimmed}
      />
      <CADBox
        position={[0, 0.25, -3.38]}
        size={[4.5, 1.5, 0.04]}
        realisticColor="#0f172a"
        emissive={isBlueprint ? '#000000' : '#0369a1'}
        emissiveIntensity={isBlueprint ? 0 : 0.35}
        isDimmed={isDimmed}
        hideEdgesInRealistic
      />

      </Obj>
      <Obj roomId={roomId} name="Projector" kind="projector">
{/* Ceiling Laser Projector */}
      <CADCylinder
        position={[0, 1.38, -0.5]}
        args={[0.05, 0.05, 0.45, 8]}
        realisticColor="#64748b"
        isDimmed={isDimmed}
      />
      <CADBox
        position={[0, 1.15, -0.5]}
        size={[0.55, 0.22, 0.52]}
        realisticColor="#f1f5f9"
        isDimmed={isDimmed}
      />
      <CADCylinder
        position={[0, 1.15, -0.82]}
        rotation={[Math.PI / 2, 0, 0]}
        args={[0.08, 0.09, 0.14, 12]}
        realisticColor="#38bdf8"
        emissive={isBlueprint ? '#000000' : '#38bdf8'}
        emissiveIntensity={isBlueprint ? 0 : 0.6}
        isDimmed={isDimmed}
      />

      </Obj>
      {/* Student Desks & Ergonomic Chairs */}
      {rows.map((z, rIdx) =>
        cols.map((x, cIdx) => (
          <Obj key={`${rIdx}-${cIdx}`} roomId={roomId} name={isComputerLab ? `Desk ${rIdx * 3 + cIdx + 1} PC` : `Bench ${rIdx * 3 + cIdx + 1}`} kind={isComputerLab ? 'pc' : 'bench'} position={[x, -0.92, z]}>
            {/* Tabletop */}
            <CADBox
              position={[0, 0.34, 0]}
              size={[1.85, 0.07, 0.7]}
              realisticColor={isComputerLab ? '#e2e8f0' : '#b48a60'}
              roughness={0.55}
              isDimmed={isDimmed}
            />
            {/* Steel Frame Legs */}
            <CADBox
              position={[-0.82, -0.05, 0]}
              size={[0.07, 0.72, 0.58]}
              realisticColor="#334155"
              metalness={0.6}
              isDimmed={isDimmed}
              hideEdgesInRealistic
            />
            <CADBox
              position={[0.82, -0.05, 0]}
              size={[0.07, 0.72, 0.58]}
              realisticColor="#334155"
              metalness={0.6}
              isDimmed={isDimmed}
              hideEdgesInRealistic
            />
            {/* Two Chairs (Seat + Backrest) */}
            {[-0.45, 0.45].map((cx, ci) => (
              <group key={ci} position={[cx, -0.18, 0.55]}>
                <CADBox position={[0, 0, 0]} size={[0.42, 0.06, 0.42]} realisticColor="#1e3a5f" isDimmed={isDimmed} hideEdgesInRealistic />
                <CADBox position={[0, 0.24, 0.18]} size={[0.4, 0.42, 0.06]} realisticColor="#1e3a5f" isDimmed={isDimmed} hideEdgesInRealistic />
                <CADCylinder position={[0, -0.16, 0]} args={[0.04, 0.04, 0.32, 8]} realisticColor="#475569" isDimmed={isDimmed} />
              </group>
            ))}

            {/* Dual Widescreen Monitors in CS/EC Classrooms */}
            {isComputerLab && (
              <>
                {[-0.45, 0.45].map((mx, mi) => (
                  <group key={mi} position={[mx, 0.62, -0.05]}>
                    <CADBox size={[0.56, 0.34, 0.04]} realisticColor="#0f172a" isDimmed={isDimmed} />
                    <CADBox
                      position={[0, 0, 0.025]}
                      size={[0.5, 0.28, 0.01]}
                      realisticColor="#0ea5e9"
                      emissive={isBlueprint ? '#000000' : '#0284c7'}
                      emissiveIntensity={isBlueprint ? 0 : 0.4}
                      isDimmed={isDimmed}
                      hideEdgesInRealistic
                    />
                    <CADBox position={[0, -0.22, -0.04]} size={[0.08, 0.12, 0.06]} realisticColor="#475569" isDimmed={isDimmed} hideEdgesInRealistic />
                  </group>
                ))}
              </>
            )}
          </Obj>
        ))
      )}
    </group>
  );
};

// --- SUBSTATION INTERIOR ---
const SubstationInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <group>
      {[-2.8, 2.8].map((tx, idx) => (
        <group key={`tx-${idx}`} position={[tx, -0.55, 0.2]}>
          {/* Steel Skid Base */}
          <CADBox position={[0, -1.05, 0]} size={[3.2, 0.16, 2.5]} realisticColor="#334155" metalness={0.6} isDimmed={isDimmed} />
          {/* Main Oil-Cooled Transformer Tank */}
          <CADBox size={[2.6, 2.0, 2.0]} realisticColor="#475569" metalness={0.55} roughness={0.4} isDimmed={isDimmed} />
          {/* Overhead Cylindrical Oil Conservator Drum */}
          <CADCylinder
            position={[-0.6, 1.38, -0.45]}
            rotation={[0, 0, Math.PI / 2]}
            args={[0.28, 0.28, 1.5, 16]}
            realisticColor="#64748b"
            metalness={0.65}
            isDimmed={isDimmed}
          />
          {/* 3-Phase Ribbed HV Ceramic Bushings */}
          {[-0.65, 0, 0.65].map((bx, bIdx) => (
            <group key={bIdx} position={[bx, 1.35, 0.35]}>
              <CADCylinder args={[0.09, 0.13, 0.72, 12]} realisticColor="#9a3412" roughness={0.35} isDimmed={isDimmed} />
              <CADCylinder position={[0, 0.18, 0]} args={[0.16, 0.16, 0.08, 12]} realisticColor="#c2410c" isDimmed={isDimmed} />
              <CADCylinder position={[0, -0.04, 0]} args={[0.17, 0.17, 0.08, 12]} realisticColor="#c2410c" isDimmed={isDimmed} />
            </group>
          ))}
          {/* Ribbed Cooling Radiator Fins on both sides */}
          {[-0.5, 0, 0.5].map((rz, rIdx) => (
            <CADBox
              key={rIdx}
              position={[idx === 0 ? 1.52 : -1.52, -0.05, rz]}
              size={[0.38, 1.65, 0.18]}
              realisticColor="#64748b"
              metalness={0.7}
              isDimmed={isDimmed}
            />
          ))}
        </group>
      ))}

      {/* HV 11kV SF6 Switchgear Lineup */}
      <CADBox position={[0, -0.35, -2.55]} size={[8.8, 2.35, 1.05]} realisticColor="#1e293b" metalness={0.5} isDimmed={isDimmed} />
      {[-3.2, -1.6, 0, 1.6, 3.2].map((sx, idx) => (
        <CADBox
          key={`sw-${idx}`}
          position={[sx, 0.35, -2.0]}
          size={[0.9, 0.18, 0.04]}
          realisticColor="#22c55e"
          emissive={isBlueprint ? '#000000' : '#16a34a'}
          emissiveIntensity={isBlueprint ? 0 : 0.7}
          isDimmed={isDimmed}
          hideEdgesInRealistic
        />
      ))}

      {/* Overhead Copper Busbar Trunking */}
      <CADBox position={[0, 1.25, 0.2]} size={[9.0, 0.18, 0.55]} realisticColor="#d97706" metalness={0.85} roughness={0.25} isDimmed={isDimmed} />
    </group>
  );
};

// --- UPS & BATTERY ROOM ---
const UPSInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <group>
      {/* Dual Modular UPS Inverter Cabinets */}
      {[-1.55, -0.15].map((ux, idx) => (
        <group key={`ups-${idx}`} position={[ux, -0.45, 0]}>
          <CADBox size={[1.15, 2.25, 1.6]} realisticColor="#1e293b" metalness={0.45} isDimmed={isDimmed} />
          <CADBox
            position={[0, 0.55, 0.82]}
            size={[0.65, 0.22, 0.04]}
            realisticColor="#38bdf8"
            emissive={isBlueprint ? '#000000' : '#0ea5e9'}
            emissiveIntensity={isBlueprint ? 0 : 0.75}
            isDimmed={isDimmed}
            hideEdgesInRealistic
          />
        </group>
      ))}

      {/* LiFePO4 Battery Rack Banks with Individual Cell Tiers */}
      {[-1.7, 1.7].map((bz, idx) => (
        <group key={`bat-${idx}`} position={[1.85, -0.5, bz]}>
          <CADBox size={[1.0, 2.05, 2.3]} realisticColor="#334155" realisticOpacity={0.45} isDimmed={isDimmed} />
          {[-0.6, -0.1, 0.4].map((by, bi) => (
            <CADBox
              key={bi}
              position={[0, by, 0]}
              size={[0.88, 0.34, 2.1]}
              realisticColor="#0f766e"
              metalness={0.35}
              isDimmed={isDimmed}
              hideEdgesInRealistic
            />
          ))}
        </group>
      ))}

      {/* FM-200 Clean-Agent Fire Suppression Cylinders */}
      {[-2.4, -1.85].map((fx, idx) => (
        <group key={`fm-${idx}`} position={[fx, -0.75, -2.6]}>
          <CADCylinder args={[0.2, 0.2, 1.55, 14]} realisticColor="#dc2626" metalness={0.45} roughness={0.35} isDimmed={isDimmed} />
          <CADCylinder position={[0, 0.88, 0]} args={[0.07, 0.1, 0.22, 10]} realisticColor="#cbd5e1" metalness={0.8} isDimmed={isDimmed} />
        </group>
      ))}
    </group>
  );
};

// --- SERVER ROOM INTERIOR ---
const ServerRoomInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';
  const racksCol = [-2.0, -0.65, 0.7, 2.05];

  return (
    <group>
      {/* Cold Aisle Server Racks */}
      {racksCol.map((x, i) => (
        <group key={`r-${i}`}>
          {[-1.55, 1.55].map((rz, rowIdx) => (
            <group key={rowIdx} position={[x, -0.35, rz]}>
              <CADBox size={[1.05, 2.45, 1.1]} realisticColor="#0f172a" metalness={0.55} roughness={0.35} isDimmed={isDimmed} />
              {/* Glowing Server Blade Activity Strips */}
              {[-0.75, -0.25, 0.25, 0.75].map((sy, si) => (
                <CADBox
                  key={si}
                  position={[0, sy, rowIdx === 0 ? 0.56 : -0.56]}
                  size={[0.82, 0.08, 0.02]}
                  realisticColor="#38bdf8"
                  emissive={isBlueprint ? '#000000' : si % 2 === 0 ? '#0ea5e9' : '#10b981'}
                  emissiveIntensity={isBlueprint ? 0 : 0.75}
                  isDimmed={isDimmed}
                  hideEdgesInRealistic
                />
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Cold-Aisle Glass Containment Doors */}
      <CADBox
        position={[-2.65, -0.35, 0]}
        size={[0.08, 2.45, 2.0]}
        realisticColor="#7dd3fc"
        realisticOpacity={0.28}
        isDimmed={isDimmed}
      />
      <CADBox
        position={[2.7, -0.35, 0]}
        size={[0.08, 2.45, 2.0]}
        realisticColor="#7dd3fc"
        realisticOpacity={0.28}
        isDimmed={isDimmed}
      />

      {/* Precision CRAC Chiller Unit */}
      <group position={[-3.35, -0.35, 0]}>
        <CADBox size={[0.9, 2.45, 1.55]} realisticColor="#cbd5e1" metalness={0.5} isDimmed={isDimmed} />
        <CADCylinder position={[0, 1.32, 0]} args={[0.35, 0.35, 0.16, 14]} realisticColor="#334155" isDimmed={isDimmed} />
      </group>

      {/* Overhead Cable Ladder Trays */}
      <CADBox position={[0, 1.15, -1.55]} size={[6.6, 0.12, 0.55]} realisticColor="#64748b" metalness={0.7} isDimmed={isDimmed} />
      <CADBox position={[0, 1.15, 1.55]} size={[6.6, 0.12, 0.55]} realisticColor="#64748b" metalness={0.7} isDimmed={isDimmed} />
    </group>
  );
};

// --- ELECTRIC BUS BAY INTERIOR ---
const BusBayInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <group>
      {/* 4 Fast DC 60kW Charging Pedestals */}
      {[-9.5, -3.2, 3.2, 9.5].map((x, i) => (
        <group key={`charger-${i}`} position={[x, -0.65, -2.55]}>
          <CADBox size={[0.58, 1.85, 0.48]} realisticColor="#e2e8f0" metalness={0.3} isDimmed={isDimmed} />
          <CADBox
            position={[0, 0.38, 0.25]}
            size={[0.36, 0.32, 0.03]}
            realisticColor="#10b981"
            emissive={isBlueprint ? '#000000' : '#10b981'}
            emissiveIntensity={isBlueprint ? 0 : 0.75}
            isDimmed={isDimmed}
            hideEdgesInRealistic
          />
          {/* Charging Cable Loop */}
          <CADTorus
            position={[0.34, 0.05, 0.12]}
            rotation={[0, Math.PI / 2, 0]}
            args={[0.28, 0.035, 8, 16]}
            realisticColor="#0f172a"
            isDimmed={isDimmed}
          />
        </group>
      ))}

      {/* 2 Realistic Sleek Electric Campus Transit Buses */}
      {[-6.4, 6.4].map((x, i) => (
        <group key={`bus-${i}`} position={[x, -0.62, 1.0]}>
          {/* Main Bus Chassis */}
          <CADBox size={[8.6, 1.95, 2.45]} realisticColor="#f8fafc" roughness={0.35} metalness={0.2} isDimmed={isDimmed} />
          {/* EV Accent Stripe */}
          <CADBox position={[0, -0.35, 1.24]} size={[8.5, 0.35, 0.03]} realisticColor="#0284c7" isDimmed={isDimmed} hideEdgesInRealistic />
          <CADBox position={[0, -0.35, -1.24]} size={[8.5, 0.35, 0.03]} realisticColor="#0284c7" isDimmed={isDimmed} hideEdgesInRealistic />
          {/* Tinted Side Passenger Windows */}
          <CADBox position={[-0.3, 0.35, 1.24]} size={[7.2, 0.85, 0.03]} realisticColor="#0f172a" roughness={0.15} metalness={0.6} isDimmed={isDimmed} hideEdgesInRealistic />
          <CADBox position={[-0.3, 0.35, -1.24]} size={[7.2, 0.85, 0.03]} realisticColor="#0f172a" roughness={0.15} metalness={0.6} isDimmed={isDimmed} hideEdgesInRealistic />
          {/* Panoramic Front Windshield */}
          <CADBox position={[4.31, 0.25, 0]} size={[0.04, 1.1, 2.2]} realisticColor="#0f172a" roughness={0.1} metalness={0.7} isDimmed={isDimmed} hideEdgesInRealistic />
          {/* Roof-Mounted EV Battery Pack Pod */}
          <CADBox position={[-0.4, 1.12, 0]} size={[4.6, 0.28, 1.7]} realisticColor="#334155" metalness={0.5} isDimmed={isDimmed} />
          {/* Glowing Headlights */}
          {[-0.85, 0.85].map((hz, hi) => (
            <CADBox
              key={hi}
              position={[4.32, -0.58, hz]}
              size={[0.04, 0.16, 0.32]}
              realisticColor="#fef08a"
              emissive={isBlueprint ? '#000000' : '#fde047'}
              emissiveIntensity={isBlueprint ? 0 : 1.0}
              isDimmed={isDimmed}
              hideEdgesInRealistic
            />
          ))}
          {/* 4 Wheels with Tires & Metallic Rims */}
          {[-2.6, 2.6].map((wx, wi) =>
            [-1.18, 1.18].map((wz, wzi) => (
              <group key={`wh-${wi}-${wzi}`} position={[wx, -0.82, wz]} rotation={[Math.PI / 2, 0, 0]}>
                <CADCylinder args={[0.42, 0.42, 0.26, 16]} realisticColor="#0f172a" roughness={0.85} isDimmed={isDimmed} />
                <CADCylinder args={[0.22, 0.22, 0.28, 12]} realisticColor="#cbd5e1" metalness={0.8} isDimmed={isDimmed} />
              </group>
            ))
          )}
        </group>
      ))}
    </group>
  );
};

// --- VLSI LAB INTERIOR ---
const VLSILabInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <group>
      {/* Glass Cleanroom Air-Shower Vestibule */}
      <group position={[-3.3, -0.32, -2.35]}>
        <CADBox size={[2.1, 2.5, 1.9]} realisticColor="#7dd3fc" realisticOpacity={0.22} isDimmed={isDimmed} />
        {/* Ceiling HEPA Fan Filter Pod */}
        <CADBox position={[0, 1.15, 0]} size={[1.8, 0.2, 1.6]} realisticColor="#e2e8f0" isDimmed={isDimmed} />
      </group>

      {/* ESD Precision CAD Workbenches */}
      {[-0.9, 2.3].map((x, i) =>
        [-1.3, 1.45].map((z, j) => (
          <group key={`vlsi-${i}-${j}`} position={[x, -0.85, z]}>
            <CADBox position={[0, 0.35, 0]} size={[2.4, 0.08, 1.2]} realisticColor="#e2e8f0" isDimmed={isDimmed} />
            <CADBox position={[-1.02, -0.1, 0]} size={[0.08, 0.82, 1.05]} realisticColor="#475569" isDimmed={isDimmed} hideEdgesInRealistic />
            <CADBox position={[1.02, -0.1, 0]} size={[0.08, 0.82, 1.05]} realisticColor="#475569" isDimmed={isDimmed} hideEdgesInRealistic />
            {/* Dual Precision CAD Monitors */}
            {[-0.55, 0.55].map((mx, mi) => (
              <group key={mi} position={[mx, 0.68, 0.1]}>
                <CADBox size={[0.72, 0.42, 0.05]} realisticColor="#0f172a" isDimmed={isDimmed} />
                <CADBox
                  position={[0, 0, -0.03]}
                  size={[0.66, 0.36, 0.01]}
                  realisticColor="#38bdf8"
                  emissive={isBlueprint ? '#000000' : '#0284c7'}
                  emissiveIntensity={isBlueprint ? 0 : 0.45}
                  isDimmed={isDimmed}
                  hideEdgesInRealistic
                />
              </group>
            ))}
            {/* Logic Analyzer / Oscilloscope Benchtop Unit */}
            <CADBox position={[0, 0.54, -0.36]} size={[0.8, 0.28, 0.38]} realisticColor="#64748b" metalness={0.4} isDimmed={isDimmed} />
          </group>
        ))
      )}
    </group>
  );
};

// --- ROBOTICS LAB INTERIOR (ARTICULATED 6-DOF ARMS) ---
const ArticulatedRobotArm: React.FC<{
  position: [number, number, number];
  flipX?: boolean;
  isDimmed?: boolean;
}> = ({ position, flipX = false, isDimmed }) => {
  const dir = flipX ? -1 : 1;
  return (
    <group position={position}>
      {/* Heavy Steel Mounting Pedestal */}
      <CADCylinder position={[0, -0.55, 0]} args={[0.52, 0.62, 0.72, 16]} realisticColor="#334155" metalness={0.7} isDimmed={isDimmed} />
      {/* Base Rotary Turret */}
      <CADCylinder position={[0, -0.05, 0]} args={[0.36, 0.4, 0.32, 16]} realisticColor="#f97316" roughness={0.35} metalness={0.4} isDimmed={isDimmed} />
      {/* Shoulder Joint Drum */}
      <CADCylinder position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]} args={[0.24, 0.24, 0.44, 14]} realisticColor="#1e293b" metalness={0.65} isDimmed={isDimmed} />
      {/* Upper Arm Segment */}
      <CADBox position={[dir * 0.14, 0.68, 0]} rotation={[0, 0, dir * -0.28]} size={[0.24, 0.95, 0.24]} realisticColor="#ea580c" roughness={0.35} isDimmed={isDimmed} />
      {/* Elbow Joint */}
      <CADCylinder position={[dir * 0.28, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]} args={[0.18, 0.18, 0.38, 14]} realisticColor="#1e293b" metalness={0.65} isDimmed={isDimmed} />
      {/* Forearm Reach Link */}
      <CADBox position={[dir * 0.68, 1.05, 0]} rotation={[0, 0, dir * 1.35]} size={[0.18, 0.85, 0.18]} realisticColor="#f97316" roughness={0.35} isDimmed={isDimmed} />
      {/* Wrist & Parallel Gripper End-Effector */}
      <CADCylinder position={[dir * 1.06, 0.88, 0]} args={[0.09, 0.09, 0.24, 12]} realisticColor="#cbd5e1" metalness={0.85} isDimmed={isDimmed} />
      <CADBox position={[dir * 1.06, 0.68, -0.08]} size={[0.05, 0.22, 0.04]} realisticColor="#94a3b8" isDimmed={isDimmed} hideEdgesInRealistic />
      <CADBox position={[dir * 1.06, 0.68, 0.08]} size={[0.05, 0.22, 0.04]} realisticColor="#94a3b8" isDimmed={isDimmed} hideEdgesInRealistic />
    </group>
  );
};

const RoboticsLabInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <group>
      {/* Dual 6-DOF Industrial Robot Cells */}
      <ArticulatedRobotArm position={[-2.0, -0.55, 0]} isDimmed={isDimmed} />
      <ArticulatedRobotArm position={[2.0, -0.55, 0]} flipX isDimmed={isDimmed} />

      {/* Safety Interlock Perimeter Cage (Glazed Mesh + Corner Posts) */}
      <CADBox
        position={[0, -0.2, 0]}
        size={[6.6, 2.2, 3.6]}
        realisticColor="#fbbf24"
        realisticOpacity={0.08}
        fillOpacity={0.08}
        isDimmed={isDimmed}
        castShadow={false}
      />

      {/* Overhead Optical MoCap Tracking Truss */}
      <CADBox position={[0, 1.15, 0]} size={[7.4, 0.14, 4.4]} realisticColor="#475569" realisticOpacity={0.25} isDimmed={isDimmed} />
      {[-3.4, 3.4].map((cx, i) =>
        [-2.0, 2.0].map((cz, j) => (
          <CADCylinder
            key={`cam-${i}-${j}`}
            position={[cx, 1.02, cz]}
            args={[0.1, 0.12, 0.18, 10]}
            realisticColor="#0f172a"
            emissive={isBlueprint ? '#000000' : '#ef4444'}
            emissiveIntensity={isBlueprint ? 0 : 0.7}
            isDimmed={isDimmed}
          />
        ))
      )}
    </group>
  );
};

// --- HIGH-VOLTAGE POWER LAB (MARX IMPULSE GENERATOR) ---
const HighVoltageLabInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  return (
    <group>
      {/* Multi-Stage Marx 300kV Impulse Generator Tower */}
      <group position={[-2.4, -0.35, 0]}>
        {/* Heavy Insulated Base */}
        <CADBox position={[0, -1.05, 0]} size={[2.0, 0.22, 2.0]} realisticColor="#334155" isDimmed={isDimmed} />
        {/* 4 Vertical Insulator Support Columns */}
        {[-0.65, 0.65].map((ix, i) =>
          [-0.65, 0.65].map((iz, j) => (
            <CADCylinder key={`col-${i}-${j}`} position={[ix, 0.15, iz]} args={[0.08, 0.08, 2.3, 10]} realisticColor="#9a3412" isDimmed={isDimmed} />
          ))
        )}
        {/* 5 Stacked High-Voltage Capacitor Stages */}
        {[-0.65, -0.25, 0.15, 0.55, 0.95].map((sy, idx) => (
          <CADBox key={`st-${idx}`} position={[0, sy, 0]} size={[1.45, 0.14, 1.45]} realisticColor="#64748b" metalness={0.7} isDimmed={isDimmed} />
        ))}
        {/* Toroidal Aluminum Corona Grading Ring at Top */}
        <CADTorus position={[0, 1.28, 0]} args={[0.78, 0.11, 12, 28]} realisticColor="#e2e8f0" metalness={0.9} roughness={0.18} isDimmed={isDimmed} />
        {/* Gleaming Spherical Spark Gap Electrodes */}
        <CADSphere position={[0, 1.38, 0.85]} radius={0.22} realisticColor="#f8fafc" metalness={0.95} roughness={0.1} isDimmed={isDimmed} />
        <CADSphere position={[0, 0.85, 0.85]} radius={0.22} realisticColor="#f8fafc" metalness={0.95} roughness={0.1} isDimmed={isDimmed} />
      </group>

      {/* Grounded Faraday Safety Enclosure */}
      <CADBox
        position={[1.9, -0.2, 0]}
        size={[3.8, 2.6, 3.8]}
        realisticColor="#38bdf8"
        realisticOpacity={0.09}
        fillOpacity={0.08}
        isDimmed={isDimmed}
        castShadow={false}
      />

      {/* High-Voltage Cylindrical Testing Transformer & Dome Electrode */}
      <group position={[1.9, -0.5, 0]}>
        <CADCylinder position={[0, -0.2, 0]} args={[0.85, 0.92, 1.55, 20]} realisticColor="#475569" metalness={0.6} isDimmed={isDimmed} />
        <CADCylinder position={[0, 0.85, 0]} args={[0.24, 0.34, 0.7, 14]} realisticColor="#9a3412" isDimmed={isDimmed} />
        <CADSphere position={[0, 1.32, 0]} radius={0.34} realisticColor="#e2e8f0" metalness={0.92} roughness={0.15} isDimmed={isDimmed} />
      </group>
    </group>
  );
};

// --- SEMINAR HALL INTERIOR ---
const SeminarHallInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';
  const tierY = [-1.05, -0.68, -0.31, 0.06];
  const tierZ = [-1.5, -0.25, 1.0, 2.25];

  return (
    <group>
      {/* Front Stage Platform */}
      <CADBox position={[0, -1.2, -2.75]} size={[10.2, 0.45, 1.5]} realisticColor="#78350f" roughness={0.65} isDimmed={isDimmed} />
      {/* Presenter Lectern */}
      <CADBox position={[-2.8, -0.6, -2.55]} size={[0.85, 0.9, 0.6]} realisticColor="#334155" isDimmed={isDimmed} />
      {/* Wide Motorized Presentation Screen */}
      <CADBox position={[0, 0.42, -3.45]} size={[7.6, 2.05, 0.08]} realisticColor="#f8fafc" emissive={isBlueprint ? '#000000' : '#0284c7'} emissiveIntensity={isBlueprint ? 0 : 0.25} isDimmed={isDimmed} />

      {/* Overhead Theatrical Lighting & Audio Truss */}
      <CADBox position={[0, 1.25, -2.1]} size={[9.0, 0.16, 0.22]} realisticColor="#475569" metalness={0.8} isDimmed={isDimmed} />
      {[-3.2, -1.1, 1.1, 3.2].map((lx, idx) => (
        <CADCylinder
          key={`spot-${idx}`}
          position={[lx, 1.05, -2.1]}
          rotation={[0.45, 0, 0]}
          args={[0.1, 0.12, 0.26, 10]}
          realisticColor="#1e293b"
          isDimmed={isDimmed}
        />
      ))}

      {/* Tiered Amphitheater Seating Rows */}
      {tierY.map((y, idx) => (
        <group key={`tier-${idx}`} position={[0, y, tierZ[idx]]}>
          <CADBox position={[0, 0, 0]} size={[10.8, 0.34, 1.15]} realisticColor="#334155" isDimmed={isDimmed} hideEdgesInRealistic />
          {/* Left & Right Seating Wings with Center Aisle */}
          <CADBox position={[-2.8, 0.36, 0.1]} size={[4.4, 0.42, 0.46]} realisticColor="#0369a1" isDimmed={isDimmed} />
          <CADBox position={[2.8, 0.36, 0.1]} size={[4.4, 0.42, 0.46]} realisticColor="#0369a1" isDimmed={isDimmed} />
        </group>
      ))}
    </group>
  );
};

// --- AIML RESEARCH LAB INTERIOR ---
const AIMLLabInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <group>
      {/* DGX Multi-GPU Compute Rack (Back-Left) */}
      <group position={[-2.15, -0.35, -2.4]}>
        <CADBox size={[1.35, 2.35, 1.15]} realisticColor="#0f172a" metalness={0.6} roughness={0.3} isDimmed={isDimmed} />
        {[-0.65, -0.2, 0.25, 0.7].map((ry, idx) => (
          <CADBox
            key={`gpu-${idx}`}
            position={[0, ry, 0.59]}
            size={[1.05, 0.14, 0.03]}
            realisticColor="#22d3ee"
            emissive={isBlueprint ? '#000000' : idx % 2 === 0 ? '#06b6d4' : '#10b981'}
            emissiveIntensity={isBlueprint ? 0 : 0.8}
            isDimmed={isDimmed}
            hideEdgesInRealistic
          />
        ))}
      </group>

      {/* Model Telemetry & Neural-Net Display Wall (Back-Center/Right) */}
      <CADBox
        position={[0.85, 0.25, -3.35]}
        size={[3.4, 1.65, 0.1]}
        realisticColor="#0f172a"
        emissive={isBlueprint ? '#000000' : '#0284c7'}
        emissiveIntensity={isBlueprint ? 0 : 0.45}
        isDimmed={isDimmed}
      />

      {/* 4 ML Dual-Monitor Researcher Workstations (2x2) */}
      {[-1.35, 1.35].map((wx, i) =>
        [-0.35, 1.85].map((wz, j) => (
          <group key={`ml-ws-${i}-${j}`} position={[wx, -0.9, wz]}>
            {/* Desk */}
            <CADBox position={[0, 0.34, 0]} size={[1.85, 0.08, 0.85]} realisticColor="#e2e8f0" isDimmed={isDimmed} />
            <CADBox position={[-0.82, -0.05, 0]} size={[0.07, 0.72, 0.72]} realisticColor="#334155" isDimmed={isDimmed} hideEdgesInRealistic />
            <CADBox position={[0.82, -0.05, 0]} size={[0.07, 0.72, 0.72]} realisticColor="#334155" isDimmed={isDimmed} hideEdgesInRealistic />
            {/* Dual Monitors */}
            {[-0.42, 0.42].map((mx, mi) => (
              <CADBox
                key={mi}
                position={[mx, 0.65, -0.18]}
                size={[0.62, 0.36, 0.04]}
                realisticColor="#0f172a"
                emissive={isBlueprint ? '#000000' : '#0ea5e9'}
                emissiveIntensity={isBlueprint ? 0 : 0.4}
                isDimmed={isDimmed}
              />
            ))}
            {/* Workstation GPU Tower */}
            <CADBox position={[0.68, -0.15, 0]} size={[0.26, 0.52, 0.52]} realisticColor="#1e293b" metalness={0.5} isDimmed={isDimmed} />
            {/* Ergonomic Chair */}
            <CADBox position={[0, -0.12, 0.68]} size={[0.48, 0.55, 0.48]} realisticColor="#0284c7" isDimmed={isDimmed} />
          </group>
        ))
      )}

      {/* Edge-AI & Vision Testbench (Right-Rear) */}
      <group position={[2.45, -0.85, -2.2]}>
        <CADBox position={[0, 0.34, 0]} size={[1.35, 0.08, 1.0]} realisticColor="#475569" isDimmed={isDimmed} />
        <CADCylinder position={[0, 0.55, 0]} args={[0.18, 0.22, 0.32, 12]} realisticColor="#f59e0b" isDimmed={isDimmed} />
      </group>
    </group>
  );
};

// --- DEAN'S EXECUTIVE SUITE ---
const DeanOfficeInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <group>
      {/* Executive Conference Table with Rounded Cylinder Ends */}
      <CADBox position={[0, -0.72, -0.45]} size={[4.4, 0.14, 2.1]} realisticColor="#78350f" roughness={0.35} isDimmed={isDimmed} />
      <CADCylinder position={[-2.2, -0.72, -0.45]} args={[1.05, 1.05, 0.14, 18]} realisticColor="#78350f" roughness={0.35} isDimmed={isDimmed} />
      <CADCylinder position={[2.2, -0.72, -0.45]} args={[1.05, 1.05, 0.14, 18]} realisticColor="#78350f" roughness={0.35} isDimmed={isDimmed} />
      <CADBox position={[-1.4, -1.12, -0.45]} size={[0.7, 0.68, 1.1]} realisticColor="#334155" isDimmed={isDimmed} />
      <CADBox position={[1.4, -1.12, -0.45]} size={[0.7, 0.68, 1.1]} realisticColor="#334155" isDimmed={isDimmed} />

      {/* Executive Chairs */}
      {[-1.8, -0.6, 0.6, 1.8].map((x, i) => (
        <group key={`conf-chair-${i}`}>
          <CADBox position={[x, -0.82, -1.82]} size={[0.52, 0.72, 0.52]} realisticColor="#1e293b" isDimmed={isDimmed} />
          <CADBox position={[x, -0.82, 0.92]} size={[0.52, 0.72, 0.52]} realisticColor="#1e293b" isDimmed={isDimmed} />
        </group>
      ))}

      {/* Dean's Corner Desk */}
      <CADBox position={[-3.8, -0.75, 2.1]} size={[2.3, 0.76, 1.1]} realisticColor="#78350f" isDimmed={isDimmed} />
      <CADBox position={[-3.8, -0.68, 2.9]} size={[0.62, 0.92, 0.62]} realisticColor="#1e293b" isDimmed={isDimmed} />

      {/* Teleconference Video Wall */}
      <CADBox
        position={[0, 0.35, -3.5]}
        size={[5.6, 1.85, 0.12]}
        realisticColor="#0f172a"
        emissive={isBlueprint ? '#000000' : '#0369a1'}
        emissiveIntensity={isBlueprint ? 0 : 0.35}
        isDimmed={isDimmed}
      />
    </group>
  );
};

// --- SCADA NOC CONTROL CENTER ---
const ControlRoomInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';

  return (
    <group>
      {/* Curved / Segmented 6x2 SCADA Video Wall */}
      <CADBox
        position={[0, 0.25, -3.25]}
        size={[5.4, 2.2, 0.14]}
        realisticColor="#0f172a"
        emissive={isBlueprint ? '#000000' : '#0284c7'}
        emissiveIntensity={isBlueprint ? 0 : 0.55}
        isDimmed={isDimmed}
      />
      <CADBox
        position={[-3.6, 0.25, -2.75]}
        rotation={[0, 0.35, 0]}
        size={[2.4, 2.2, 0.14]}
        realisticColor="#0f172a"
        emissive={isBlueprint ? '#000000' : '#0ea5e9'}
        emissiveIntensity={isBlueprint ? 0 : 0.5}
        isDimmed={isDimmed}
      />
      <CADBox
        position={[3.6, 0.25, -2.75]}
        rotation={[0, -0.35, 0]}
        size={[2.4, 2.2, 0.14]}
        realisticColor="#0f172a"
        emissive={isBlueprint ? '#000000' : '#0ea5e9'}
        emissiveIntensity={isBlueprint ? 0 : 0.5}
        isDimmed={isDimmed}
      />

      {/* Operator Control Consoles */}
      {[-2.55, 2.55].map((cx, ci) => (
        <group key={`op-${ci}`} position={[cx, -0.75, 0.05]}>
          <CADBox size={[3.3, 0.78, 1.2]} realisticColor="#1e293b" metalness={0.45} isDimmed={isDimmed} />
          {[-0.75, 0.75].map((mx, mi) => (
            <CADBox
              key={mi}
              position={[mx, 0.6, 0.1]}
              size={[0.78, 0.44, 0.06]}
              realisticColor="#38bdf8"
              emissive={isBlueprint ? '#000000' : '#0ea5e9'}
              emissiveIntensity={isBlueprint ? 0 : 0.6}
              isDimmed={isDimmed}
              hideEdgesInRealistic
            />
          ))}
          <CADBox position={[0, -0.05, 1.05]} size={[0.62, 0.85, 0.62]} realisticColor="#334155" isDimmed={isDimmed} />
        </group>
      ))}
    </group>
  );
};

// --- ROOFTOP SOLAR ARRAY, HVAC CHILLERS & 5G TELECOM MAST ---
const RooftopChillerUnit: React.FC<{ position: [number, number, number]; isDimmed?: boolean }> = ({
  position,
  isDimmed,
}) => {
  const fan1Ref = useRef<THREE.Group>(null);
  const fan2Ref = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (fan1Ref.current) fan1Ref.current.rotation.y += delta * 4.5;
    if (fan2Ref.current) fan2Ref.current.rotation.y += delta * 4.5;
  });

  return (
    <group position={position}>
      {/* Chiller Housing */}
      <CADBox size={[3.4, 1.4, 1.8]} realisticColor="#cbd5e1" metalness={0.55} roughness={0.35} isDimmed={isDimmed} />
      {/* Condenser Louver Grilles */}
      <CADBox position={[0, 0, 0.92]} size={[2.9, 1.0, 0.04]} realisticColor="#334155" isDimmed={isDimmed} hideEdgesInRealistic />
      {/* Dual Top Fan Shrouds + Spinning Blades */}
      {[-0.85, 0.85].map((fx, idx) => (
        <group key={idx} position={[fx, 0.76, 0]}>
          <CADCylinder args={[0.58, 0.62, 0.18, 16]} realisticColor="#475569" isDimmed={isDimmed} />
          <group ref={idx === 0 ? fan1Ref : fan2Ref} position={[0, 0.04, 0]}>
            <CADBox size={[0.98, 0.04, 0.14]} realisticColor="#0f172a" isDimmed={isDimmed} hideEdgesInRealistic />
            <CADBox size={[0.14, 0.04, 0.98]} realisticColor="#0f172a" isDimmed={isDimmed} hideEdgesInRealistic />
          </group>
        </group>
      ))}
    </group>
  );
};

const RooftopArrayInterior: React.FC<{ isDimmed?: boolean }> = ({ isDimmed }) => {
  const { renderMode } = useSceneTheme();
  const isBlueprint = renderMode === 'blueprint';
  const panelXs = [-10, -6, -2, 2, 6, 10];

  return (
    <group>
      {/* 6 Tilted Monocrystalline Solar PV Arrays with Aluminum Support Struts */}
      {panelXs.map((x, i) => (
        <group key={`pv-${i}`} position={[x, -0.05, 0.4]}>
          {/* Mounting Struts */}
          <CADCylinder position={[-1.1, -0.45, -1.2]} args={[0.05, 0.05, 1.25, 8]} realisticColor="#94a3b8" isDimmed={isDimmed} />
          <CADCylinder position={[1.1, -0.45, -1.2]} args={[0.05, 0.05, 1.25, 8]} realisticColor="#94a3b8" isDimmed={isDimmed} />
          <CADCylinder position={[-1.1, -0.75, 1.2]} args={[0.05, 0.05, 0.65, 8]} realisticColor="#94a3b8" isDimmed={isDimmed} />
          <CADCylinder position={[1.1, -0.75, 1.2]} args={[0.05, 0.05, 0.65, 8]} realisticColor="#94a3b8" isDimmed={isDimmed} />

          {/* Tilted PV Panel Table */}
          <group position={[0, 0.22, 0]} rotation={[0.35, 0, 0]}>
            <CADBox size={[3.3, 0.08, 3.8]} realisticColor="#cbd5e1" metalness={0.7} isDimmed={isDimmed} />
            <CADBox
              position={[0, 0.05, 0]}
              size={[3.12, 0.02, 3.62]}
              realisticColor="#0f2952"
              roughness={0.15}
              metalness={0.75}
              isDimmed={isDimmed}
            />
          </group>
        </group>
      ))}

      {/* Rooftop HVAC Chiller Plant (West side, aligned with HVAC Riser) */}
      <RooftopChillerUnit position={[-10.5, -0.3, -7.0]} isDimmed={isDimmed} />

      {/* Tapered 4-Leg Steel Lattice 5G Telecom & Microwave Tower */}
      <group position={[0, -0.9, -2.0]}>
        {/* Concrete Tower Foundation Pad */}
        <CADBox position={[0, 0.1, 0]} size={[2.0, 0.2, 2.0]} realisticColor="#475569" isDimmed={isDimmed} />
        {/* 4 Tapered Lattice Corner Legs */}
        {[
          [-0.6, -0.6, 0.06, -0.06],
          [0.6, -0.6, -0.06, -0.06],
          [-0.6, 0.6, 0.06, 0.06],
          [0.6, 0.6, -0.06, 0.06],
        ].map(([lx, lz, rz, rx], idx) => (
          <CADCylinder
            key={`leg-${idx}`}
            position={[lx * 0.72, 2.5, lz * 0.72]}
            rotation={[rx, 0, rz]}
            args={[0.05, 0.08, 5.0, 8]}
            realisticColor="#cbd5e1"
            metalness={0.8}
            isDimmed={isDimmed}
          />
        ))}
        {/* Horizontal Lattice Ring Braces */}
        {[1.1, 2.3, 3.5, 4.7].map((ry, idx) => {
          const w = 1.45 - idx * 0.2;
          return (
            <CADBox
              key={`ring-${idx}`}
              position={[0, ry, 0]}
              size={[w, 0.06, w]}
              realisticColor="#94a3b8"
              realisticOpacity={0.3}
              isDimmed={isDimmed}
            />
          );
        })}
        {/* Microwave Parabolic Drum Dish */}
        <CADCylinder
          position={[-0.7, 3.6, 0.35]}
          rotation={[Math.PI / 2, 0, 0.35]}
          args={[0.52, 0.42, 0.32, 18]}
          realisticColor="#f8fafc"
          isDimmed={isDimmed}
        />
        {/* 3-Sector 5G MIMO Panel Antennas */}
        {[
          [0.65, 4.4, 0],
          [-0.65, 4.4, 0],
          [0, 4.4, 0.65],
        ].map(([ax, ay, az], idx) => (
          <CADBox
            key={`mimo-${idx}`}
            position={[ax, ay, az]}
            size={[0.2, 1.15, 0.28]}
            realisticColor="#f1f5f9"
            isDimmed={isDimmed}
          />
        ))}
        {/* Lightning Arrestor Spire & Aviation Warning Beacon */}
        <CADCylinder position={[0, 5.4, 0]} args={[0.03, 0.05, 1.2, 8]} realisticColor="#e2e8f0" metalness={0.9} isDimmed={isDimmed} />
        <CADSphere
          position={[0, 6.02, 0]}
          radius={0.11}
          realisticColor="#ef4444"
          emissive={isBlueprint ? '#000000' : '#ef4444'}
          emissiveIntensity={isBlueprint ? 0 : 1.4}
          isDimmed={isDimmed}
        />
      </group>
    </group>
  );
};

