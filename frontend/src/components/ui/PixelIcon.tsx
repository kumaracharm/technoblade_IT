"use client";

import React from "react";

export type PixelIconName =
  | "phone"
  | "gate"
  | "torch"
  | "chest"
  | "book"
  | "grass"
  | "map"
  | "pickaxe"
  | "bell"
  | "seal"
  | "heart"
  | "shield"
  | "wrench"
  | "alert"
  | "check"
  | "x"
  | "sun"
  | "moon"
  | "logout"
  | "user";

type Grid = string[];

const ICONS: Record<PixelIconName, { grid: Grid; palette: Record<string, string> }> = {
  phone: {
    palette: { a: "currentColor", b: "#4fe3e0" },
    grid: [
      "..aaaa..",
      ".abbbba.",
      ".abbbba.",
      ".abbbba.",
      ".abbbba.",
      ".abbbba.",
      "..aaaa..",
      "...aa...",
    ],
  },
  gate: {
    palette: { a: "#a87a00", b: "#f5c542" },
    grid: [
      "aaaaaaaa",
      "abbbbbba",
      "ab.aa.ba",
      "ab.aa.ba",
      "aaaaaaaa",
      "ab.aa.ba",
      "ab.aa.ba",
      "aa....aa",
    ],
  },
  torch: {
    palette: { f: "#ff3b2a", g: "#f5c542", w: "#8b5a2b" },
    grid: [
      "...fg...",
      "..fggf..",
      "...gg...",
      "...ww...",
      "...ww...",
      "...ww...",
      "...ww...",
      "...ww...",
    ],
  },
  chest: {
    palette: { w: "#9c6b30", d: "#6b461c", g: "#f5c542" },
    grid: [
      "wwwwwwww",
      "wddddddw",
      "wwwggwww",
      "dddddddd",
      "wwwggwww",
      "wddddddw",
      "wddddddw",
      "wwwwwwww",
    ],
  },
  book: {
    palette: { c: "#3d63c9", p: "#fbf7ec", g: "#f5c542" },
    grid: [
      ".cccccc.",
      ".cggggc.",
      ".cppppc.",
      ".cppppc.",
      ".cppppc.",
      ".cppppc.",
      ".cccccc.",
      "........",
    ],
  },
  grass: {
    palette: { g: "#3ccf63", d: "#18924a", s: "#8b5a2b" },
    grid: [
      "gggggggg",
      "gdggggdg",
      "ggddggdg",
      "ssssssss",
      "ssssssss",
      "ssssssss",
      "ssssssss",
      "ssssssss",
    ],
  },
  map: {
    palette: { p: "#efe8d8", l: "#4a74e0", g: "#3ccf63", r: "#ff3b2a" },
    grid: [
      "pppppppp",
      "pggppppp",
      "pgggpllp",
      "pppppllp",
      "pprppppp",
      "ppppgggp",
      "ppppgggp",
      "pppppppp",
    ],
  },
  pickaxe: {
    palette: { i: "#4fe3e0", w: "#8b5a2b" },
    grid: [
      "..iiii..",
      ".ii..ii.",
      ".i..w..i",
      "...w....",
      "..w.....",
      ".w......",
      "w.......",
      "........",
    ],
  },
  bell: {
    palette: { g: "#f5c542", d: "#a87a00" },
    grid: [
      "...gg...",
      "..gggg..",
      "..gggg..",
      ".gggggg.",
      ".gggggg.",
      "gggggggg",
      "...dd...",
      "........",
    ],
  },
  seal: {
    palette: { g: "#f5c542", r: "#c81e14" },
    grid: [
      "..gggg..",
      ".ggrrgg.",
      "ggrrrrgg",
      "ggrrrrgg",
      ".ggrrgg.",
      "..gggg..",
      "..r..r..",
      ".r....r.",
    ],
  },
  heart: {
    palette: { r: "#ff3b2a", d: "#c81e14", h: "#ffd1cc" },
    grid: [
      ".rr..rr.",
      "rhhrrddr",
      "rhrrrrdr",
      "rrrrrrdr",
      ".rrrrdr.",
      "..rrdr..",
      "...rr...",
      "........",
    ],
  },
  shield: {
    palette: { b: "#4a74e0", s: "#a3a8bd" },
    grid: [
      "ssssssss",
      "sbbbbbbs",
      "sbbbbbbs",
      "sbbbbbbs",
      ".sbbbbs.",
      ".sbbbbs.",
      "..sbbs..",
      "...ss...",
    ],
  },
  wrench: {
    palette: { s: "#a3a8bd", d: "#6f7385" },
    grid: [
      "....ss..",
      "...s..s.",
      "...sss..",
      "..ss....",
      ".ss.....",
      "ss......",
      "d.......",
      "........",
    ],
  },
  alert: {
    palette: { y: "#f5c542", k: "#1f1a12" },
    grid: [
      "...yy...",
      "..yyyy..",
      "..ykky..",
      ".yykkyy.",
      ".yykkyy.",
      "yyyyyyyy",
      "yyykkyyy",
      "yyyyyyyy",
    ],
  },
  check: {
    palette: { g: "#3ccf63" },
    grid: [
      "........",
      "......gg",
      ".....gg.",
      ".g..gg..",
      ".gggg...",
      "..gg....",
      "........",
      "........",
    ],
  },
  x: {
    palette: { r: "#ff3b2a" },
    grid: [
      "........",
      ".r....r.",
      "..r..r..",
      "...rr...",
      "...rr...",
      "..r..r..",
      ".r....r.",
      "........",
    ],
  },
  sun: {
    palette: { y: "#f5c542" },
    grid: [
      "...yy...",
      ".y.yy.y.",
      "..yyyy..",
      "yyyyyyyy",
      "yyyyyyyy",
      "..yyyy..",
      ".y.yy.y.",
      "...yy...",
    ],
  },
  moon: {
    palette: { y: "#f5c542" },
    grid: [
      "...yyy..",
      "..yyy...",
      ".yyy....",
      ".yyy....",
      ".yyy....",
      "..yyy...",
      "...yyy..",
      "........",
    ],
  },
  logout: {
    palette: { a: "currentColor", r: "#ff3b2a" },
    grid: [
      "aaaa....",
      "a.......",
      "a...rr..",
      "a..rrrr.",
      "a...rr..",
      "a.......",
      "aaaa....",
      "........",
    ],
  },
  user: {
    palette: { a: "currentColor", b: "#4fe3e0" },
    grid: [
      "..aaaa..",
      ".abbbba.",
      ".abbbba.",
      "..aaaa..",
      ".aaaaaa.",
      "aaaaaaaa",
      "aaaaaaaa",
      "........",
    ],
  },
};

interface PixelIconProps {
  name: PixelIconName;
  size?: number;
  className?: string;
}

export function PixelIcon({ name, size = 24, className = "" }: PixelIconProps) {
  const def = ICONS[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {def.grid.map((row, y) =>
        row.split("").map((ch, x) => {
          if (ch === ".") return null;
          const fill = def.palette[ch] ?? "currentColor";
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
        })
      )}
    </svg>
  );
}
