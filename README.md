# 3D CAD Blueprint Digital Twin — Engineering College Campus

An interactive, pure architectural CAD blueprint digital twin of an engineering college campus built with React, Three.js (`@react-three/fiber` and `@react-three/drei`), and Tailwind CSS.

## Visual & Architectural Features
- **Pure Architectural CAD Blueprint Aesthetic**: Deep blueprint blue (`#0B3B75`), crisp white wireframe lines (`THREE.EdgesGeometry` / `THREE.LineBasicMaterial`), and translucent dark-blue glass fills (`opacity: 0.12`).
- **Precision Multi-Storey Geometry**:
  - **Plane 01 (Infrastructure & Utility Core)**: 11kV Substation with transformers, UPS & battery room, Tier-III Server Datacenter, electric bus bay.
  - **Plane 02 (Academic Wing)**: Classrooms CR-101 to CR-104 with tiered desks, podiums, smartboards, and central corridor.
  - **Plane 03 (Research & Advanced Labs)**: VLSI Lab, Robotics Lab with 6-DOF arms & MoCap rigs, High-Voltage Power Lab with Marx impulse generator, and Centennial Seminar Hall.
  - **Plane 04 (Admin & Network Backbone)**: Dean's Executive Suite, Campus SCADA & NOC Control Center, rooftop solar PV array, and 5G telecom lattice mast.
- **Animated Utility Conduits & Pulse Flow**: 3D conduits with live glowing white current/data pulses flowing from ground infrastructure through risers to each room.
- **Interactive Controls**:
  - Layer-by-layer inspection (Plane 01 to Plane 04) with smooth vertical exploded view slider.
  - Smooth camera lerping with OrbitControls and view presets (ISO 3D, Top Plan, Front Elevation, West Elevation, Reset View).
  - Room drill-down: clicking any room smoothly focuses and highlights its wireframe.

## Getting Started

### Prerequisites
- Node.js (v18+)
- npm

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```
