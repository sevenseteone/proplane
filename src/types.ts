/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type FurnitureType = 'desk_l' | 'cabinet_modular' | 'meeting_table' | 'workstation_quad';

export interface MdfColor {
  id: string;
  name: string;
  namePt: string;
  hex: string;
  pricePerBoard: number; // in BRL/R$
  textureTint: string; // Tailwind class color or inline color
  grainType: 'linear' | 'ambient' | 'none';
  description: string;
}

export interface Part {
  id: string;              // unique reference e.g., TMP-01
  name: string;            // Name in Portuguese
  length: number;          // length in mm (wood grain direction usually follows length)
  width: number;           // width in mm
  thickness: number;       // thickness in mm (e.g., 25mm, 18mm, 6mm)
  quantity: number;        // how many of this part
  materialId: string;      // MDF variant used
  category: 'structural' | 'tampo' | 'fechamento' | 'gaveta' | 'fundo' | 'acessorio';
  
  // Edge banding flags (4 sides: Length 1, Length 2, Width 1, Width 2)
  edgeBanding: {
    l1: boolean; // Top length
    l2: boolean; // Bottom length
    w1: boolean; // Left width
    w2: boolean; // Right width
    thickness: 1 | 2; // Edge tape thickness: 1mm or 2mm
  };

  // 3D Visualizer fields
  pos3d: { x: number; y: number; z: number };       // 3D coordinates relative to center
  size3d: { w: number; h: number; d: number };     // orientation sizes in 3D box
  explodeDir: { x: number; y: number; z: number };  // direction vector for exploded view
  colorOverride?: string;                          // for special items like metal feet, glass screens
}

export interface HardwareItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  category: 'screws' | 'hinges' | 'slides' | 'handles' | 'grommet' | 'locks' | 'feet' | 'brackets' | 'other';
}

export interface EdgeTapeResult {
  thickness1mmMeter: number;
  thickness2mmMeter: number;
  mdfBoardsCount: { [materialId: string]: number };
  mdfBoardsM2: { [materialId: string]: number };
}

export interface ProjectDimensions {
  width: number;       // overall width (Lado A) in mm
  height: number;      // overall height in mm
  depth: number;       // overall depth (Lado B) in mm
  auxWidth?: number;   // auxiliary width (mainly for L-desk return)
  auxDepth?: number;   // auxiliary depth
}

export interface BoardCostConfig {
  mdfM2Price: number; // standard BRL/m2
  edgeTape1mmPrice: number; // BRL/meter
  edgeTape2mmPrice: number; // BRL/meter
}
