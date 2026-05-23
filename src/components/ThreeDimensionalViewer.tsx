/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Rotate3d, Maximize, ZoomIn, ZoomOut, Compass, Sparkles, RefreshCw, Eye, Move, Check } from 'lucide-react';
import { Part, ProjectDimensions, MdfColor } from '../types';
import { MATERIALS } from '../data';

interface ThreeDimensionalViewerProps {
  parts: Part[];
  dimensions: ProjectDimensions;
  selectedPartId: string | null;
  onSelectPart: (id: string | null) => void;
  explodeFactor: number;
  onExplodeChange: (val: number) => void;
  selectedMaterial: MdfColor;
  showDimensions: boolean;
  onShowDimensionsToggle: (val: boolean) => void;
}

export default function ThreeDimensionalViewer({
  parts,
  dimensions,
  selectedPartId,
  onSelectPart,
  explodeFactor,
  onExplodeChange,
  selectedMaterial,
  showDimensions,
  onShowDimensionsToggle,
}: ThreeDimensionalViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // 3D View Camera States
  const [yaw, setYaw] = useState<number>(-0.62);     // Rotation around Y-axis (left-right)
  const [pitch, setPitch] = useState<number>(0.42);   // Rotation around X-axis (up-down)
  const [zoom, setZoom] = useState<number>(0.35);     // Scale factor
  const [offsetX, setOffsetX] = useState<number>(0);  // Pan offset X
  const [offsetY, setOffsetY] = useState<number>(-20); // Pan offset Y
  
  // Interaction states
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragMode, setDragMode] = useState<'orbit' | 'pan'>('orbit');
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Reset standard viewpoints
  const setPresetView = (view: '3d' | 'top' | 'front' | 'side') => {
    setOffsetX(0);
    setOffsetY(-20);
    if (view === '3d') {
      setYaw(-0.62);
      setPitch(0.42);
      setZoom(0.35);
    } else if (view === 'top') {
      setYaw(0);
      setPitch(Math.PI / 2);
      setZoom(0.32);
    } else if (view === 'front') {
      setYaw(0);
      setPitch(0);
      setZoom(0.35);
    } else if (view === 'side') {
      setYaw(Math.PI / 2);
      setPitch(0);
      setZoom(0.35);
    }
  };

  // Zoom helpers
  const handleZoomIn = () => setZoom(prev => Math.min(3.0, prev * 1.15));
  const handleZoomOut = () => setZoom(prev => Math.max(0.1, prev / 1.15));
  const handleReset = () => {
    setPresetView('3d');
    onExplodeChange(0);
  };

  // Convert a 3D coordinate to rotated 2D display coordinate
  const project3d = (
    x: number,
    y: number,
    z: number,
    width: number,
    height: number
  ) => {
    // 1. Rotate around Y axis (Yaw)
    const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
    const z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
    
    // 2. Rotate around X axis (Pitch)
    const x2 = x1;
    const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
    const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
    
    // Camera projections with simple offset coordinates (isometric-ish orthographic feel)
    const screenX = width / 2 + x2 * zoom + offsetX;
    const screenY = height / 2 - y2 * zoom + offsetY;
    
    return { x: screenX, y: screenY, depth: z2 };
  };

  // 3D Box vertices configuration
  const getBoxFaces = (part: Part, factor: number) => {
    const { w, h, d } = part.size3d;
    const hw = w / 2;
    const hh = h / 2;
    const hd = d / 2;
    
    // Apply exploded movement
    const ex = part.explodeDir.x * factor * 200;
    const ey = part.explodeDir.y * factor * 200;
    const ez = part.explodeDir.z * factor * 200;
    
    const cx = part.pos3d.x + ex;
    const cy = part.pos3d.y + ey;
    const cz = part.pos3d.z + ez;
    
    // Vertices coordinates in 3D
    const localVertices = [
      { x: cx - hw, y: cy - hh, z: cz - hd }, // v0
      { x: cx + hw, y: cy - hh, z: cz - hd }, // v1
      { x: cx + hw, y: cy + hh, z: cz - hd }, // v2
      { x: cx - hw, y: cy + hh, z: cz - hd }, // v3
      { x: cx - hw, y: cy - hh, z: cz + hd }, // v4
      { x: cx + hw, y: cy - hh, z: cz + hd }, // v5
      { x: cx + hw, y: cy + hh, z: cz + hd }, // v6
      { x: cx - hw, y: cy + hh, z: cz + hd }, // v7
    ];
    
    // 6 Faces of structural cuboids
    return [
      {
        name: 'tampo', // Top
        partId: part.id,
        indices: [3, 7, 6, 2],
        normal: { x: 0, y: 1, z: 0 },
        center: { x: cx, y: cy + hh, z: cz },
        vertices: localVertices
      },
      {
        name: 'corpo', // Front
        partId: part.id,
        indices: [4, 5, 6, 7],
        normal: { x: 0, y: 0, z: 1 },
        center: { x: cx, y: cy, z: cz + hd },
        vertices: localVertices
      },
      {
        name: 'costas', // Back
        partId: part.id,
        indices: [0, 3, 2, 1],
        normal: { x: 0, y: 0, z: -1 },
        center: { x: cx, y: cy, z: cz - hd },
        vertices: localVertices
      },
      {
        name: 'esquerda', // Left
        partId: part.id,
        indices: [0, 4, 7, 3],
        normal: { x: -1, y: 0, z: 0 },
        center: { x: cx - hw, y: cy, z: cz },
        vertices: localVertices
      },
      {
        name: 'direita', // Right
        partId: part.id,
        indices: [1, 2, 6, 5],
        normal: { x: 1, y: 0, z: 0 },
        center: { x: cx + hw, y: cy, z: cz },
        vertices: localVertices
      },
      {
        name: 'base', // Bottom
        partId: part.id,
        indices: [0, 1, 5, 4],
        normal: { x: 0, y: -1, z: 0 },
        center: { x: cx, y: cy - hh, z: cz },
        vertices: localVertices
      }
    ];
  };

  // Compile all faces and sort back-to-front (Painters Algorithm)
  const sortedProjFaces = useMemo(() => {
    if (!canvasRef.current) return [];
    
    const width = canvasRef.current.width;
    const height = canvasRef.current.height;
    const allFaces: any[] = [];
    
    parts.forEach(part => {
      const faces = getBoxFaces(part, explodeFactor);
      
      faces.forEach(face => {
        // Collect 3D face vertices
        const points2D = face.indices.map(idx => {
          const pt3d = face.vertices[idx];
          return project3d(pt3d.x, pt3d.y, pt3d.z, width, height);
        });
        
        // Calculate average projection depth
        const avgDepth = points2D.reduce((acc, pt) => acc + pt.depth, 0) / 4;
        
        // Find material configuration
        let colorHex = selectedMaterial.hex;
        if (part.materialId === 'mdf_branco') {
          colorHex = '#efefef'; // interior white boards
        } else if (part.colorOverride) {
          colorHex = part.colorOverride;
        } else {
          // fetch individual materials if configured differently
          const matchMat = MATERIALS.find(m => m.id === part.materialId);
          if (matchMat) colorHex = matchMat.hex;
        }
        
        // Compute structural surface normal angle to source light {0.4, 1.0, 0.4}
        // Easy shading depending on absolute direction
        let shadeFactor = 0.85;
        if (face.normal.y > 0) shadeFactor = 1.0;        // top face (vibrant)
        else if (face.normal.y < 0) shadeFactor = 0.52;   // bottom face (dark shadow)
        else if (face.normal.z > 0) shadeFactor = 0.90;   // front
        else if (face.normal.z < 0) shadeFactor = 0.76;   // back / modesty panel
        else if (face.normal.x < 0) shadeFactor = 0.80;   // left
        else if (face.normal.x > 0) shadeFactor = 0.83;   // right
        
        allFaces.push({
          part,
          faceName: face.name,
          corners: points2D,
          depth: avgDepth,
          colorHex,
          shadeFactor,
          originalNormal: face.normal,
          center3D: face.center
        });
      });
    });
    
    // Sort descending of depths (smaller values rendered first)
    return allFaces.sort((a,b) => a.depth - b.depth);
  }, [parts, yaw, pitch, zoom, offsetX, offsetY, explodeFactor, selectedMaterial]);

  // Handle Redraw Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 1. Draw Technical Grid on Floor (Z-X Plane at H = -height/2)
    const floorY = -dimensions.height / 2;
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1.0;
    
    // Draw horizontal lines across floor grid
    const gridSize = 1200;
    const gridStep = 150;
    
    for (let x = -gridSize; x <= gridSize; x += gridStep) {
      ctx.beginPath();
      const pStart = project3d(x, floorY, -gridSize, canvas.width, canvas.height);
      const pEnd = project3d(x, floorY, gridSize, canvas.width, canvas.height);
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();
    }
    
    for (let z = -gridSize; z <= gridSize; z += gridStep) {
      ctx.beginPath();
      const pStart = project3d(-gridSize, floorY, z, canvas.width, canvas.height);
      const pEnd = project3d(gridSize, floorY, z, canvas.width, canvas.height);
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();
    }
    
    // Draw origin Compass reference under the block
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const orig = project3d(-gridSize/1.5, floorY, gridSize/1.5, canvas.width, canvas.height);
    const xAxis = project3d(-gridSize/1.5 + 200, floorY, gridSize/1.5, canvas.width, canvas.height);
    const zAxis = project3d(-gridSize/1.5, floorY, gridSize/1.5 - 200, canvas.width, canvas.height);
    const yAxis = project3d(-gridSize/1.5, floorY + 200, gridSize/1.5, canvas.width, canvas.height);
    
    // X Axis Red
    ctx.strokeStyle = '#ef4444';
    ctx.beginPath(); ctx.moveTo(orig.x, orig.y); ctx.lineTo(xAxis.x, xAxis.y); ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.font = '9px monospace'; ctx.fillText('X (Largura)', xAxis.x + 5, xAxis.y);

    // Z Axis Blue
    ctx.strokeStyle = '#3b82f6';
    ctx.beginPath(); ctx.moveTo(orig.x, orig.y); ctx.lineTo(zAxis.x, zAxis.y); ctx.stroke();
    ctx.fillStyle = '#3b82f6'; ctx.fillText('Z (Profundidade)', zAxis.x - 10, zAxis.y + 12);
    
    // Y Axis Green
    ctx.strokeStyle = '#10b981';
    ctx.beginPath(); ctx.moveTo(orig.x, orig.y); ctx.lineTo(yAxis.x, yAxis.y); ctx.stroke();
    ctx.fillStyle = '#10b981'; ctx.fillText('Y (Altura)', yAxis.x, yAxis.y - 5);

    // 2. Render all sorted MDF Faces
    sortedProjFaces.forEach(f => {
      const { part, corners, colorHex, shadeFactor } = f;
      const isSelected = part.id === selectedPartId;
      const isHovered = part.id === hoveredPartId;
      
      // Calculate color shading
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 4; i++) {
        ctx.lineTo(corners[i].x, corners[i].y);
      }
      ctx.closePath();
      
      // Compute shaded RGB/HSL
      // Helper to convert hex to shaded color
      const shadedColor = shadeHexColor(colorHex, shadeFactor);
      
      ctx.fillStyle = shadedColor;
      ctx.fill();
      
      // Draw standard clean structural borders (wireframe overlay)
      ctx.strokeStyle = isSelected 
        ? '#d97706' // Golden border for selected piece
        : (isHovered ? '#0ea5e9' : 'rgba(30, 41, 59, 0.15)'); // Blue for hovered, light gray for standard
      
      ctx.lineWidth = isSelected ? 2.5 : (isHovered ? 1.8 : 0.8);
      ctx.stroke();

      // Stylish micro grain overlays on amadeirado colors
      if (part.category !== 'acessorio' && selectedMaterial.grainType === 'linear' && part.materialId !== 'mdf_branco') {
        ctx.save();
        ctx.clip(); // restrict draw grain to inside panel
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
        ctx.lineWidth = 0.5;
        
        // Draw 5 vertical lines relative to the projection
        const pCentre = project3d(f.center3D.x, f.center3D.y, f.center3D.z, canvas.width, canvas.height);
        for (let j = -3; j <= 3; j++) {
          ctx.beginPath();
          ctx.moveTo(pCentre.x - 30, pCentre.y + j * 8);
          ctx.lineTo(pCentre.x + 30, pCentre.y + j * 8);
          ctx.stroke();
        }
        ctx.restore();
      }
      
      // If the part is selected, highlight standard faces with subtle translucent gold overlay
      if (isSelected) {
        ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
        ctx.fill();
      }
    });

    // 3. Draw Dimension Lines (Linhas de Cotas)
    if (showDimensions) {
      renderDimensionLines(ctx, canvas.width, canvas.height);
    }
  }, [sortedProjFaces, hoveredPartId, selectedPartId, showDimensions, dimensions]);

  // Direct Hex Shading
  const shadeHexColor = (color: string, percent: number): string => {
    let f = parseInt(color.slice(1), 16),
      t = percent < 1 ? 0 : 255,
      p = percent < 1 ? 1 - percent : percent - 1,
      R = f >> 16,
      G = (f >> 8) & 0x00ff,
      B = f & 0x0000ff;
    
    // simple math multiplier for shading
    return (
      '#' +
      (
        0x1000000 +
        Math.round((t - R) * p + R) * 0x10000 +
        Math.round((t - G) * p + G) * 0x100 +
        Math.round((t - B) * p + B)
      )
        .toString(16)
        .slice(1)
    );
  };

  // Render high accuracy leader vectors for dimensions
  const renderDimensionLines = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const floorY = -dimensions.height / 2;
    const maxW = dimensions.width;
    const maxH = dimensions.height;
    const maxD = dimensions.depth;
    
    // Draw main overall outline dimensions (W x H x D) if nothing or return is chosen
    ctx.lineWidth = 1.0;
    ctx.font = 'bold 10px monospace';
    
    // If no part is selected, show general bounding box limits of furniture
    if (!selectedPartId) {
      // A. LARGURA TOTAL (Red line, offset front)
      const wStart = project3d(-maxW/2, floorY - 30, maxD/2 + 80, w, h);
      const wEnd = project3d(maxW/2, floorY - 30, maxD/2 + 80, w, h);
      drawLeaderLine(ctx, wStart, wEnd, `LARGURA TOTAL L1: ${maxW}mm`);

      // B. ALTURA TOTAL (Green line, offset side)
      const hStart = project3d(maxW/2 + 80, floorY, maxD/2, w, h);
      const hEnd = project3d(maxW/2 + 80, floorY + maxH, maxD/2, w, h);
      drawLeaderLine(ctx, hStart, hEnd, `ALTURA H1: ${maxH}mm`);

      // C. PROFUNDIDADE TOTAL (Blue line)
      const dStart = project3d(-maxW/2 - 80, floorY, -maxD/2, w, h);
      const dEnd = project3d(-maxW/2 - 80, floorY, maxD/2, w, h);
      drawLeaderLine(ctx, dStart, dEnd, `PROFUNDIDADE D1: ${maxD}mm`);
    } else {
      // Find selected part details and draw its dimension box directly!
      const part = parts.find(p => p.id === selectedPartId);
      if (part) {
        // Find outer vertices offset by explode factor
        const ex = part.explodeDir.x * explodeFactor * 200;
        const ey = part.explodeDir.y * explodeFactor * 200;
        const ez = part.explodeDir.z * explodeFactor * 200;
        
        const cx = part.pos3d.x + ex;
        const cy = part.pos3d.y + ey;
        const cz = part.pos3d.z + ez;

        const hw = part.size3d.w / 2;
        const hh = part.size3d.h / 2;
        const hd = part.size3d.d / 2;

        // Draw structural length (which is Length parameter, let's identify which axis matches best)
        // Draw part size specifications directly suspended near the part in golden yellow!
        ctx.strokeStyle = '#d97706';
        ctx.fillStyle = '#b45309';

        const pA = project3d(cx - hw, cy - hh - 20, cz + hd + 20, w, h);
        const pB = project3d(cx + hw, cy - hh - 20, cz + hd + 20, w, h);
        drawLeaderLine(ctx, pA, pB, `${part.length} mm (C)`, '#d97706', '#b45309');

        const pC = project3d(cx + hw + 20, cy - hh, cz + hd + 20, w, h);
        const pD = project3d(cx + hw + 20, cy + hh, cz + hd + 20, w, h);
        drawLeaderLine(ctx, pC, pD, `${part.thickness}mm (E)`, '#f59e0b', '#b45309');

        const pE = project3d(cx + hw + 20, cy - hh - 20, cz - hd, w, h);
        const pF = project3d(cx + hw + 20, cy - hh - 20, cz + hd, w, h);
        drawLeaderLine(ctx, pE, pF, `${part.width} mm (L)`, '#10b981', '#10b981');
      }
    }
  };

  // Draw arrow shape and line vector
  const drawLeaderLine = (
    ctx: CanvasRenderingContext2D,
    start: { x: number; y: number },
    end: { x: number; y: number },
    label: string,
    strokeColor: string = '#475569',
    textColor: string = '#334155'
  ) => {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.2;
    ctx.fillStyle = textColor;
    
    // Draw continuous line
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    // Draw ticked leader nodes (standard carpentry ticks)
    ctx.beginPath();
    // Start tick
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.sqrt(dx*dx + dy*dy);
    if (len > 0) {
      const ux = dx / len;
      const uy = dy / len;
      // Perpendicular vector
      const px = -uy;
      const py = ux;
      
      // Draw tick at start
      ctx.moveTo(start.x - px * 6 - ux * 2, start.y - py * 6 - uy * 2);
      ctx.lineTo(start.x + px * 6 + ux * 2, start.y + py * 6 + uy * 2);
      
      // Draw tick at end
      ctx.moveTo(end.x - px * 6 - ux * 2, end.y - py * 6 - uy * 2);
      ctx.lineTo(end.x + px * 6 + ux * 2, end.y + py * 6 + uy * 2);
      ctx.stroke();
    }
    
    // Draw centered text label with clean styling
    const midX = (start.x + end.x) / 2;
    const midY = (start.y + end.y) / 2;
    
    ctx.save();
    ctx.translate(midX, midY - 6);
    
    // Fill text back color for legibility
    ctx.font = 'bold 9.5px monospace';
    const textWidth = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(-textWidth/2 - 4, -8, textWidth + 8, 12);
    
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  };

  // Collision detection of cursor pointing on pieces (front-to-back testing)
  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    
    if (isDragging) {
      const startX = dragStartRef.current.x;
      const startY = dragStartRef.current.y;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      
      if (dragMode === 'orbit') {
        const sensitive = 0.006;
        setYaw(prev => prev + dx * sensitive);
        // Tilt bounds to prevent turning upside down
        setPitch(prev => Math.max(-Math.PI/2 + 0.05, Math.min(Math.PI/2 - 0.05, prev - dy * sensitive)));
      } else {
        // Pan Mode
        setOffsetX(prev => prev + dx * 0.85);
        setOffsetY(prev => prev + dy * 0.85);
      }
      dragStartRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    
    // Hover Raycasting: check from closest face to backwards
    let foundPartId: string | null = null;
    
    // Traverse in reverse order of drawing (front face tested first)
    for (let i = sortedProjFaces.length - 1; i >= 0; i--) {
      const face = sortedProjFaces[i];
      if (isPointInsidePolygon({ x: mx, y: my }, face.corners)) {
        foundPartId = face.part.id;
        break;
      }
    }
    
    if (foundPartId !== hoveredPartId) {
      setHoveredPartId(foundPartId);
    }
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // Left click moves camera, right click pans, shift/ctrl + left click pans
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
    if (e.button === 2 || e.shiftKey) {
      setDragMode('pan');
    } else {
      setDragMode('orbit');
    }
  };

  const handleCanvasMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(false);
    
    // If dragging was very minor, count it as a clean item selection click
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    
    const clickDx = Math.abs(e.clientX - dragStartRef.current.x);
    const clickDy = Math.abs(e.clientY - dragStartRef.current.y);
    
    if (clickDx < 3 && clickDy < 3) {
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      
      let clickedPartId: string | null = null;
      for (let i = sortedProjFaces.length - 1; i >= 0; i--) {
        const face = sortedProjFaces[i];
        if (isPointInsidePolygon({ x: mx, y: my }, face.corners)) {
          clickedPartId = face.part.id;
          break;
        }
      }
      onSelectPart(clickedPartId);
    }
  };

  // Prevent default context menu on right click to allow panning
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  // Helper Math function: Point in Convex Polygon Ray-casting
  const isPointInsidePolygon = (
    pt: { x: number; y: number },
    polygon: { x: number; y: number }[]
  ): boolean => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x, yi = polygon[i].y;
      const xj = polygon[j].x, yj = polygon[j].y;
      
      const intersect = ((yi > pt.y) !== (yj > pt.y))
          && (pt.x < (xj - xi) * (pt.y - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  };

  return (
    <div className="flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative h-full">
      {/* 3D Header/Control Indicators */}
      <div className="flex flex-wrap items-center justify-between px-4 py-3 bg-slate-950/80 border-b border-slate-800 backdrop-blur-md z-10 gap-2">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse" />
          <h3 className="text-white text-xs font-mono uppercase tracking-wider">
            Painel de Visualização CAD 3D
          </h3>
          {hoveredPartId && (
            <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono transition-all">
              mira: {parts.find(p => p.id === hoveredPartId)?.name.split(' ')[0]}
            </span>
          )}
        </div>

        {/* Action presets */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPresetView('3d')}
            className={`px-2.5 py-1 text-[11px] rounded font-medium transition ${
              yaw !== 0 && pitch !== 0 ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            3D Isométrica
          </button>
          <button
            onClick={() => setPresetView('top')}
            className="px-2.5 py-1 text-[11px] rounded font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
          >
            Planta (Superior)
          </button>
          <button
            onClick={() => setPresetView('front')}
            className="px-2.5 py-1 text-[11px] rounded font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
          >
            Elevação (Frontal)
          </button>
          <button
            onClick={() => setPresetView('side')}
            className="px-2.5 py-1 text-[11px] rounded font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 transition"
          >
            Lateral
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 relative bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] overflow-hidden min-h-[400px]">
        <canvas
          id="furniture3dCanvas"
          ref={canvasRef}
          width={760}
          height={480}
          onMouseMove={handleCanvasMouseMove}
          onMouseDown={handleCanvasMouseDown}
          onMouseUp={handleCanvasMouseUp}
          onContextMenu={handleContextMenu}
          className="w-full h-full cursor-grab active:cursor-grabbing outline-none"
        />

        {/* Hover / Click status indicators */}
        <div className="absolute bottom-4 left-4 bg-slate-950/85 border border-slate-800 rounded-xl px-4 py-2.5 text-xs select-none backdrop-blur shadow-lg flex flex-col gap-1 max-w-[280px]">
          <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[10px]">
            <Compass className="w-3.5 h-3.5 text-blue-500" />
            <span>INTERAÇÃO</span>
          </div>
          <p className="text-[11px] text-slate-300">
            Arraste para <strong className="text-white">Rotacionar</strong>. Shift+Arraste para <strong className="text-white">Mover</strong>. Roda do mouse amplia. Clique na peça para destacar.
          </p>
        </div>

        {/* View Controls float rail */}
        <div className="absolute right-4 bottom-4 flex flex-col gap-1.5 z-10">
          <button
            onClick={handleZoomIn}
            title="Aumentar Zoom"
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-950/90 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition shadow-lg"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          <button
            onClick={handleZoomOut}
            title="Diminuir Zoom"
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-950/90 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition shadow-lg"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <button
            onClick={handleReset}
            title="Redefinir Câmera e Explodido"
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-950/90 border border-slate-800 text-slate-200 hover:text-white hover:bg-blue-600 transition shadow-lg"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Explosive sliders */}
        <div className="absolute left-4 top-4 bg-slate-950/85 border border-slate-800 rounded-xl px-4 py-3 text-xs backdrop-blur shadow-lg w-[240px]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium font-sans flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-yellow-500" /> 
              Vista Explodida
            </span>
            <span className="text-amber-400 font-mono text-[11px] font-bold">
              {Math.round(explodeFactor * 100)}%
            </span>
          </div>
          <input
            id="explodeSlider"
            type="range"
            min="0"
            max="1.0"
            step="0.01"
            value={explodeFactor}
            onChange={(e) => onExplodeChange(parseFloat(e.target.value))}
            className="w-full accent-blue-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
          />
          <p className="text-[9.5px] text-slate-400 mt-1">
            Permite ver todos os painéis e o plano de encaixe estrutural.
          </p>
        </div>

        {/* Selected Part Overlay Card */}
        {selectedPartId && (
          <div className="absolute top-4 right-4 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs backdrop-blur-md shadow-xl w-[250px] transition-all">
            {(() => {
              const part = parts.find(p => p.id === selectedPartId);
              if (!part) return null;
              return (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-amber-400 font-mono text-[10px] font-bold leading-none bg-amber-500/20 px-1.5 py-0.5 rounded">
                      {part.id}
                    </span>
                    <button
                      onClick={() => onSelectPart(null)}
                      className="text-slate-400 hover:text-white text-[10px] font-mono leading-none"
                    >
                      [Fechar]
                    </button>
                  </div>
                  <h4 className="text-white font-medium text-[12px]">{part.name}</h4>
                  <div className="grid grid-cols-3 gap-1 bg-slate-950/50 p-1.5 rounded border border-slate-800 text-center text-slate-300 font-mono text-[10px] my-1">
                    <div>
                      <div className="text-[8px] text-slate-500">Comp.</div>
                      <div className="font-semibold text-white">{part.length}</div>
                    </div>
                    <div>
                      <div className="text-[8px] text-slate-500">Larg.</div>
                      <div className="font-semibold text-white">{part.width}</div>
                    </div>
                    <div>
                      <div className="text-[8px] text-slate-500">Espes.</div>
                      <div className="font-semibold text-amber-400">{part.thickness}mm</div>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400 flex flex-col gap-0.5 font-mono">
                    <div>Fita de borda: <span className="text-slate-200">{part.edgeBanding.thickness}mm</span></div>
                    <div>Bordas cobertas: <span className="text-slate-200">
                      {[
                        part.edgeBanding.l1 ? 'Comp 1' : '',
                        part.edgeBanding.l2 ? 'Comp 2' : '',
                        part.edgeBanding.w1 ? 'Larg 1' : '',
                        part.edgeBanding.w2 ? 'Larg 2' : '',
                      ].filter(Boolean).join(', ') || 'Nenhuma'}
                    </span></div>
                    <div>Material: <span className="text-slate-200">{MATERIALS.find(m => m.id === part.materialId)?.name || 'MDF Branco'}</span></div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Footer dimension toggle box */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-t border-slate-800/80">
        <label className="flex items-center gap-2 cursor-pointer group text-slate-300 select-none">
          <input
            id="dimToggle"
            type="checkbox"
            checked={showDimensions}
            onChange={(e) => onShowDimensionsToggle(e.target.checked)}
            className="w-4 h-4 text-blue-500 border-slate-700 bg-slate-800 rounded focus:ring-blue-500 focus:ring-offset-slate-900 focus:ring-2"
          />
          <span className="text-xs font-medium font-sans group-hover:text-white transition">
            Mostrar Linhas de Medida (Cotas CAD)
          </span>
        </label>
        
        {/* Status dimensions quick report */}
        <div className="text-[11px] font-mono text-slate-400 font-medium">
          Dimen: <span className="text-white">{dimensions.width}</span> x{' '}
          <span className="text-white">{dimensions.height}</span> x{' '}
          <span className="text-white">{dimensions.depth}</span> mm
        </div>
      </div>
    </div>
  );
}
