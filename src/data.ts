/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { MdfColor, Part, ProjectDimensions, HardwareItem, FurnitureType } from './types';

export const MATERIALS: MdfColor[] = [
  {
    id: 'mdf_carvalho',
    name: 'MDF Carvalho Malte',
    namePt: 'MDF Carvalho Malte (Madeira Quente)',
    hex: '#cfa97c',
    pricePerBoard: 295.00,
    textureTint: 'bg-[#cfa97c]',
    grainType: 'linear',
    description: 'MDF Amadeirado texturizado com veios lineares horizontais. Tonalidade média aconchegante, ideal para tampos e frentes.'
  },
  {
    id: 'mdf_nogal',
    name: 'MDF Nogal Terracota',
    namePt: 'MDF Nogal Terracota (Madeira Escura)',
    hex: '#784d33',
    pricePerBoard: 315.00,
    textureTint: 'bg-[#784d33]',
    grainType: 'linear',
    description: 'MDF Amadeirado escuro de padrão nobre e sofisticado. Toque elegante com nós sutis, ideal para escritórios executivos.'
  },
  {
    id: 'mdf_grafite',
    name: 'MDF Grafite TX',
    namePt: 'MDF Grafite TX (Matte Moderno)',
    hex: '#404347',
    pricePerBoard: 245.00,
    textureTint: 'bg-[#404347]',
    grainType: 'ambient',
    description: 'MDF Cinza Escuro de textura microtexturada matte. Altamente resistente, contemporâneo, excelente para corpos e tampos.'
  },
  {
    id: 'mdf_branco',
    name: 'MDF Branco Supremo',
    namePt: 'MDF Branco Supremo (Liso Brilhante)',
    hex: '#f7f7f7',
    pricePerBoard: 215.00,
    textureTint: 'bg-[#f7f7f7]',
    grainType: 'none',
    description: 'MDF Branco absoluto microtexturado. O mais versátil e econômico do mercado, padrão higiênico e luminoso.'
  }
];

export interface FurnitureTemplate {
  type: FurnitureType;
  name: string;
  description: string;
  minDimensions: { width: number; height: number; depth: number };
  maxDimensions: { width: number; height: number; depth: number };
  defaultDimensions: { width: number; height: number; depth: number; auxWidth?: number; auxDepth?: number };
  generateParts: (dims: ProjectDimensions, materialId: string) => Part[];
  generateHardware: (parts: Part[], dims: ProjectDimensions) => HardwareItem[];
}

// Fixed board size variables in Brazil (Duratex / Arauco standards)
export const BOARD_WIDTH_MM = 2750;
export const BOARD_HEIGHT_MM = 1840;
export const BOARD_AREA_M2 = (BOARD_WIDTH_MM * BOARD_HEIGHT_MM) / 1000000; // ~ 5.06 m²

// Dynamic Part Generation for Furniture
export const FURNITURE_TEMPLATES: Record<FurnitureType, FurnitureTemplate> = {
  desk_l: {
    type: 'desk_l',
    name: 'Mesa Diretiva em L com Gaveteiro',
    description: 'Mesa de diretoria corporativa com tampo engrossado de 25mm, painel frontal (saiote) de privacidade, retorno lateral integrado e gaveteiro pedestal com 3 gavetas.',
    minDimensions: { width: 1400, height: 720, depth: 1400 },
    maxDimensions: { width: 2200, height: 800, depth: 2000 },
    defaultDimensions: {
      width: 1800,
      height: 750,
      depth: 1600,
      auxWidth: 900, // length of return extending from main desk side
      auxDepth: 550  // depth of the return table top
    },
    generateParts: (dims, matId) => {
      const W = dims.width;
      const H = dims.height;
      const D = dims.depth;
      const rLen = dims.auxWidth || 950; // return desk length
      const rDep = dims.auxDepth || 500; // return desk depth

      const parts: Part[] = [];

      // 1. TAMPO PRINCIPAL (MDF 25mm)
      // Placed at very top
      parts.push({
        id: 'TAMP-01',
        name: 'Tampo Principal da Mesa',
        length: W,
        width: 800,
        thickness: 25,
        quantity: 1,
        materialId: matId,
        category: 'tampo',
        edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 2 },
        pos3d: { x: 0, y: H/2 - 12.5, z: 0 },
        size3d: { w: W, h: 25, d: 800 },
        explodeDir: { x: 0, y: 1.2, z: 0 }
      });

      // 2. TAMPO AUXILIAR / DE RETORNO (MDF 25mm)
      // Positioned perpendicular under the main top overlap or flush
      // Connecting to the left side (L shape)
      const returnZOffset = -(800/2 + rLen/2);
      parts.push({
        id: 'TAMP-02',
        name: 'Tampo Lateral Auxiliar de Retorno',
        length: rLen,
        width: rDep,
        thickness: 25,
        quantity: 1,
        materialId: matId,
        category: 'tampo',
        edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 2 },
        pos3d: { x: -(W/2 - rDep/2), y: (H - 25)/2 - 12.5, z: returnZOffset },
        size3d: { w: rDep, h: 25, d: rLen },
        explodeDir: { x: -0.8, y: 1.0, z: -0.5 }
      });

      // 3. LATERAL ESQUERDA DA MESA (Pé Painel - MDF 25mm)
      // Placed at left side of main desk
      parts.push({
        id: 'LAT-01',
        name: 'Lateral Painel - Esquerda',
        length: H - 25,
        width: 760,
        thickness: 25,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: true, w2: true, thickness: 2 },
        pos3d: { x: -W/2 + 12.5, y: -12.5, z: 10 },
        size3d: { w: 25, h: H - 25, d: 760 },
        explodeDir: { x: -1.2, y: 0, z: 0 }
      });

      // 4. LATERAL DIREITA DA MESA (Pé Painel - MDF 25mm)
      // Placed at right side of main desk, supports main table
      parts.push({
        id: 'LAT-02',
        name: 'Lateral Painel - Direita',
        length: H - 25,
        width: 760,
        thickness: 25,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: true, w2: true, thickness: 2 },
        pos3d: { x: W/2 - 12.5, y: -12.5, z: 10 },
        size3d: { w: 25, h: H - 25, d: 760 },
        explodeDir: { x: 1.2, y: 0, z: 0 }
      });

      // 5. SAIOTE / PAINEL FRONTAL DE PRIVACIDADE (MDF 18mm)
      parts.push({
        id: 'SAI-01',
        name: 'Saiote Frontal (Privacidade)',
        length: W - 100,
        width: 400,
        thickness: 18,
        quantity: 1,
        materialId: matId,
        category: 'fechamento',
        edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 1 },
        pos3d: { x: 0, y: (H - 25)/2 - 150, z: 250 },
        size3d: { w: W - 100, h: 400, d: 18 },
        explodeDir: { x: 0, y: 0, z: 1.5 }
      });

      // 6. LATERAL EXTREMA DE RETORNO (Pé do L - MDF 25mm)
      // Placed at far end of the return top
      parts.push({
        id: 'LAT-03',
        name: 'Lateral Pé de Apoio do Retorno',
        length: H - 25,
        width: rDep - 20,
        thickness: 25,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: true, w2: true, thickness: 2 },
        pos3d: { x: -(W/2 - rDep/2), y: -12.5, z: returnZOffset - rLen/2 + 12.5 },
        size3d: { w: rDep - 20, h: H - 25, d: 25 },
        explodeDir: { x: -1.0, y: 0, z: -1.2 }
      });

      // 7. GAVETEIRO PEDESTAL INTEGRADO (MDF 18mm)
      // Placed under the return desk near the corner or at the end
      // Let's model a beautiful 3-drawer storage box under return desk
      const gW = 390; // width of drawer unit
      const gH = 500; // height of drawer carcass
      const gD = 450; // depth of drawer carcass
      const gX = -(W/2 - rDep + gW/2 + 20); // offset position
      const gZ = returnZOffset + 50;       // inside the desk
      const gY = -((H - 25)/2) + gH/2;      // standing on floor with tiny levelling feet

      // Side panel Left
      parts.push({
        id: 'GAV-LAT-E',
        name: 'Gaveteiro - Lateral Esquerda',
        length: gH,
        width: gD,
        thickness: 18,
        quantity: 1,
        materialId: 'mdf_branco', // Standard white carcass is common in planned furniture
        category: 'fechamento',
        edgeBanding: { l1: true, l2: false, w1: true, w2: true, thickness: 1 },
        pos3d: { x: gX - gW/2 + 9, y: gY, z: gZ },
        size3d: { w: 18, h: gH, d: gD },
        explodeDir: { x: -0.5, y: 0, z: -0.2 }
      });

      // Side panel Right
      parts.push({
        id: 'GAV-LAT-D',
        name: 'Gaveteiro - Lateral Direita',
        length: gH,
        width: gD,
        thickness: 18,
        quantity: 1,
        materialId: 'mdf_branco',
        category: 'fechamento',
        edgeBanding: { l1: true, l2: false, w1: true, w2: true, thickness: 1 },
        pos3d: { x: gX + gW/2 - 9, y: gY, z: gZ },
        size3d: { w: 18, h: gH, d: gD },
        explodeDir: { x: 0.5, y: 0, z: -0.2 }
      });

      // Base panel
      parts.push({
        id: 'GAV-BASE',
        name: 'Gaveteiro - Base Inferior',
        length: gW - 36,
        width: gD,
        thickness: 18,
        quantity: 1,
        materialId: 'mdf_branco',
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: gX, y: gY - gH/2 + 9, z: gZ },
        size3d: { w: gW - 36, h: 18, d: gD },
        explodeDir: { x: 0, y: -0.5, z: 0 }
      });

      // Top panel
      parts.push({
        id: 'GAV-TOPO',
        name: 'Gaveteiro - Tampo Superior Interno',
        length: gW - 36,
        width: gD,
        thickness: 18,
        quantity: 1,
        materialId: 'mdf_branco',
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: gX, y: gY + gH/2 - 9, z: gZ },
        size3d: { w: gW - 36, h: 18, d: gD },
        explodeDir: { x: 0, y: 0.5, z: 0 }
      });

      // Drawer fronts (using selected cabinet material facings, MDF 18mm)
      // 3 Drawers: fronts are 384 x 150 each roughly
      for (let i = 0; i < 3; i++) {
        const offsetFrontY = gY - gH/2 + 82 + i * 160;
        parts.push({
          id: `GAV-FR-0${i+1}`,
          name: `Frente de Gaveta 0${i+1} (${i === 2 ? 'Funda' : 'Rasa'})`,
          length: 384,
          width: 156,
          thickness: 18,
          quantity: 1,
          materialId: matId,
          category: 'fechamento',
          edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 2 },
          pos3d: { x: gX, y: offsetFrontY, z: gZ + gD/2 + 10 },
          size3d: { w: 384, h: 156, d: 18 },
          explodeDir: { x: 0, y: 0.1, z: 1.0 }
        });

        // Drawer inner boxes (short MDF 15mm white boxes for cutlery/folders)
        // Back, Front, 2x Sides and bottom
        parts.push({
          id: `GAV-IN-LAT-${i+1}`,
          name: `Gaveta - Laterais Internas (Par) 0${i+1}`,
          length: 400,
          width: 110,
          thickness: 15,
          quantity: 2,
          materialId: 'mdf_branco',
          category: 'gaveta',
          edgeBanding: { l1: true, l2: false, w1: false, w2: false, thickness: 1 },
          pos3d: { x: gX, y: offsetFrontY - 10, z: gZ - 20 },
          size3d: { w: gW - 60, h: 110, d: 400 }, // simulated box shape for 3D outline
          explodeDir: { x: 0, y: 0.05, z: 0.8 }
        });
      }

      // Fundo traseiro gaveteiro (MDF 6mm)
      parts.push({
        id: 'GAV-FUNDO',
        name: 'Gaveteiro - Fundo de Proteção',
        length: gH - 10,
        width: gW - 10,
        thickness: 6,
        quantity: 1,
        materialId: 'mdf_branco',
        category: 'fundo',
        edgeBanding: { l1: false, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: gX, y: gY, z: gZ - gD/2 - 3 },
        size3d: { w: gW - 10, h: gH - 10, d: 6 },
        explodeDir: { x: 0, y: 0, z: -0.8 }
      });

      return parts;
    },
    generateHardware: (parts, dims) => {
      // Pedestal drawer hardware + overall structural joinery screws
      const drawCount = 3;
      return [
        { id: 'h_screw_4550', name: 'Parafuso Cabeça Chata 4.5 x 50mm (Estrutural)', quantity: 24, unit: 'un', unitPrice: 0.35, category: 'screws' },
        { id: 'h_screw_3514', name: 'Parafuso Cabeça Flangeada 3.5 x 14mm (Corrediça/Pés)', quantity: 48, unit: 'un', unitPrice: 0.15, category: 'screws' },
        { id: 'h_minifix', name: 'Kit Girofix / Minifix (Pino + Tambor + Capa)', quantity: 18, unit: 'un', unitPrice: 1.80, category: 'brackets' },
        { id: 'h_slide_teles', name: 'Corrediça Telescópica Zincada 450mm H45', quantity: drawCount, unit: 'par', unitPrice: 32.00, category: 'slides' },
        { id: 'h_handle_perf', name: 'Puxador de Alumínio Embutido Perfil 300mm', quantity: drawCount, unit: 'un', unitPrice: 19.50, category: 'handles' },
        { id: 'h_feet_reg', name: 'Sapatas Reguláveis Reforçadas (Nivelamento)', quantity: 8, unit: 'un', unitPrice: 4.80, category: 'feet' },
        { id: 'h_bracket_cant', name: 'Cantoneira de Fixação Metálica com Capa Plástica', quantity: 12, unit: 'un', unitPrice: 1.20, category: 'brackets' },
        { id: 'h_lock_ped', name: 'Fechadura Frontal para Gaveteiro de Oficina', quantity: 1, unit: 'un', unitPrice: 16.50, category: 'locks' }
      ];
    }
  },

  cabinet_modular: {
    type: 'cabinet_modular',
    name: 'Armário Arquivo Credência Modular',
    description: 'Armário baixo tipo credência comercial, de 2 portas de abrir equipadas com amortecedores de fechamento suave, rodapé elevado revestido, divisória interna robusta e 4 prateleiras móveis ajustáveis.',
    minDimensions: { width: 800, height: 700, depth: 400 },
    maxDimensions: { width: 1600, height: 1100, depth: 600 },
    defaultDimensions: {
      width: 1200,
      height: 850,
      depth: 450
    },
    generateParts: (dims, matId) => {
      const W = dims.width;
      const H = dims.height;
      const D = dims.depth;

      const pHeight = H - 25 - 60; // total cabinet inner carcass height (total height panel - top panel (25) - kickplate (60))
      const pDepth = D - 20; // 20mm setback of side panels for flush doors in front
      const pWidth = W - 36; // internal opening width

      const parts: Part[] = [];

      // 1. TAMPO SUPERIOR DO ARMÁRIO (MDF 25mm resistente para peso)
      parts.push({
        id: 'CAB-TAMP-SP',
        name: 'Tampo Superior Principal',
        length: W,
        width: D,
        thickness: 25,
        quantity: 1,
        materialId: matId,
        category: 'tampo',
        edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 2 },
        pos3d: { x: 0, y: H/2 - 12.5, z: 0 },
        size3d: { w: W, h: 25, d: D },
        explodeDir: { x: 0, y: 1.2, z: 0 }
      });

      // 2. BASE DO CORPO (MDF 18mm)
      parts.push({
        id: 'CAB-BASE-INF',
        name: 'Base Inferior do Armário',
        length: pWidth,
        width: pDepth,
        thickness: 18,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: 0, y: -H/2 + 69, z: 10 },
        size3d: { w: pWidth, h: 18, d: pDepth },
        explodeDir: { x: 0, y: -0.8, z: 0 }
      });

      // 3. LATERAIS ESQUERDA E DIREITA (MDF 18mm)
      // Height: overall Height - top thickness (25) - kickplate (60)
      parts.push({
        id: 'CAB-LAT-ESQ',
        name: 'Lateral do Corpo - Esquerda',
        length: pHeight,
        width: pDepth,
        thickness: 18,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: true, w2: true, thickness: 1 },
        pos3d: { x: -W/2 + 9, y: (60 - 25)/2, z: 10 },
        size3d: { w: 18, h: pHeight, d: pDepth },
        explodeDir: { x: -1.2, y: 0, z: 0 }
      });

      parts.push({
        id: 'CAB-LAT-DIR',
        name: 'Lateral do Corpo - Direita',
        length: pHeight,
        width: pDepth,
        thickness: 18,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: true, w2: true, thickness: 1 },
        pos3d: { x: W/2 - 9, y: (60 - 25)/2, z: 10 },
        size3d: { w: 18, h: pHeight, d: pDepth },
        explodeDir: { x: 1.2, y: 0, z: 0 }
      });

      // 4. RODAPÉ FRONTAL E TRASEIRO (MDF 18mm estrutural elevado)
      // Placed under the base plate
      parts.push({
        id: 'CAB-ROD-FR',
        name: 'Rodapé Frontal Recuado',
        length: pWidth,
        width: 60,
        thickness: 18,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: 0, y: -H/2 + 30, z: pDepth/2 - 30 },
        size3d: { w: pWidth, h: 60, d: 18 },
        explodeDir: { x: 0, y: -0.6, z: 0.8 }
      });

      parts.push({
        id: 'CAB-ROD-TR',
        name: 'Rodapé Traseiro de Sustentação',
        length: pWidth,
        width: 60,
        thickness: 18,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: false, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: 0, y: -H/2 + 30, z: -pDepth/2 + 30 },
        size3d: { w: pWidth, h: 60, d: 18 },
        explodeDir: { x: 0, y: -0.6, z: -0.8 }
      });

      // 5. DIVISÓRIA CENTRAL VERTICAL (MDF 18mm)
      const divHeight = pHeight - 18; // minus base plate thickness
      const divZ = 10;
      const shWidth = (pWidth - 18) / 2 - 2; // shelf width with 2mm clearance

      parts.push({
        id: 'CAB-DIV-CEN',
        name: 'Divisória Central Vertical',
        length: divHeight,
        width: pDepth - 20, // slightly recessed for cables or back gap
        thickness: 18,
        quantity: 1,
        materialId: 'mdf_branco', // White inside carcass is elegant and clean
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: 0, y: (60 - 25)/2 + 9, z: divZ },
        size3d: { w: 18, h: divHeight, d: pDepth - 20 },
        explodeDir: { x: 0.1, y: 0.1, z: 0 }
      });

      // 6. PRATELEIRAS MÓVEIS / REGULÁVEIS (MDF 18mm)
      // Default 4 shelves (2 on left, 2 on right)
      parts.push({
        id: 'CAB-PRAT-REG',
        name: 'Prateleiras Móveis Ajustáveis',
        length: shWidth,
        width: pDepth - 30,
        thickness: 18,
        quantity: 4,
        materialId: 'mdf_branco',
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: -W/4, y: (60 - 25)/3, z: divZ }, // representation in 3D
        size3d: { w: shWidth, h: 18, d: pDepth - 30 },
        explodeDir: { x: 0, y: 0.4, z: 0.5 }
      });

      // 7. PORTAS DE ABRIR EM LADO A LADO (MDF 18mm)
      // Standard 2 door fronts in chosen material, spanning full height carcass
      const doorW = (W - 8) / 2; // full cabinet width divided by 2 with gaps
      const doorH = pHeight - 4; // carcass height with gap
      parts.push({
        id: 'CAB-PORT-E',
        name: 'Porta Batente - Esquerda',
        length: doorH,
        width: doorW,
        thickness: 18,
        quantity: 1,
        materialId: matId,
        category: 'fechamento',
        edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 2 },
        pos3d: { x: -doorW/2 - 2, y: (60 - 25)/2, z: pDepth/2 + 18 },
        size3d: { w: doorW, h: doorH, d: 18 },
        explodeDir: { x: -0.7, y: 0, z: 1.2 }
      });

      parts.push({
        id: 'CAB-PORT-D',
        name: 'Porta Batente - Direita',
        length: doorH,
        width: doorW,
        thickness: 18,
        quantity: 1,
        materialId: matId,
        category: 'fechamento',
        edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 2 },
        pos3d: { x: doorW/2 + 2, y: (60 - 25)/2, z: pDepth/2 + 18 },
        size3d: { w: doorW, h: doorH, d: 18 },
        explodeDir: { x: 0.7, y: 0, z: 1.2 }
      });

      // 8. COSTA TRASEIRA / FUNDO DO ARMÁRIO (MDF 6mm)
      parts.push({
        id: 'CAB-FUNDO-G',
        name: 'Fundo Inteiriço Traseiro',
        length: H - 25 - 10,
        width: W - 10,
        thickness: 6,
        quantity: 1,
        materialId: 'mdf_branco',
        category: 'fundo',
        edgeBanding: { l1: false, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: 0, y: -5, z: -pDepth/2 - 3 },
        size3d: { w: W - 10, h: H - 25 - 10, d: 6 },
        explodeDir: { x: 0, y: 0, z: -1.3 }
      });

      return parts;
    },
    generateHardware: (parts, dims) => {
      return [
        { id: 'h_screw_4550', name: 'Parafuso Cabeça Chata 4.5 x 50mm (Estrutural)', quantity: 18, unit: 'un', unitPrice: 0.35, category: 'screws' },
        { id: 'h_screw_3514', name: 'Parafuso Cabeça Chata 3.5 x 14mm', quantity: 38, unit: 'un', unitPrice: 0.15, category: 'screws' },
        { id: 'h_hinge_co', name: 'Dobradiça Caneco 35mm com Amortecedor Reta', quantity: 6, unit: 'un', unitPrice: 12.50, category: 'hinges' },
        { id: 'h_handle_alum', name: 'Puxador de Alumínio Escovado Barra 250mm', quantity: 2, unit: 'un', unitPrice: 22.00, category: 'handles' },
        { id: 'h_shelf_sup', name: 'Suporte de Aço Pino para Prateleira Móvel (Marmota)', quantity: 16, unit: 'un', unitPrice: 0.60, category: 'brackets' },
        { id: 'h_feet_pin', name: 'Sapatas Reguláveis Internas Tipo Prego para Gabinete', quantity: 6, unit: 'un', unitPrice: 2.20, category: 'feet' },
        { id: 'h_minifix', name: 'Kit Conexão Girofix / Minifix para Armadores', quantity: 12, unit: 'un', unitPrice: 1.80, category: 'brackets' }
      ];
    }
  },

  meeting_table: {
    type: 'meeting_table',
    name: 'Mesa de Reunião Corporativa Oval',
    description: 'Mesa de reuniões sofisticada para 8 cooperadores, contendo tampo amplo segmentado e engrossado em robustos 38mm com cantos curvos ovais, duas caixas elétricas de inox para conexões (grommet) e três colunas de pé em MDF vazadas tipo caixa para passagem interna de fiação estrutural.',
    minDimensions: { width: 1800, height: 730, depth: 900 },
    maxDimensions: { width: 3200, height: 780, depth: 1500 },
    defaultDimensions: {
      width: 2600,
      height: 750,
      depth: 1200
    },
    generateParts: (dims, matId) => {
      const W = dims.width;
      const H = dims.height;
      const D = dims.depth;

      const parts: Part[] = [];

      // 1. TAMPO DIVIDIDO EM DOIS (TAMPO ESQUERDO) - MDF 38mm (composto de 25mm + 15mm engrossamento de borda)
      // Custom planning split table into 2 halves for transport
      parts.push({
        id: 'MTG-TAMP-E',
        name: 'Tampo Principal Oval - Lado Esquerdo',
        length: W / 2,
        width: D,
        thickness: 38,
        quantity: 1,
        materialId: matId,
        category: 'tampo',
        edgeBanding: { l1: true, l2: true, w1: true, w2: false, thickness: 2 },
        pos3d: { x: -W/4, y: H/2 - 19, z: 0 },
        size3d: { w: W/2, h: 38, d: D },
        explodeDir: { x: -0.6, y: 1.2, z: 0 }
      });

      // 2. TAMPO DIREITO
      parts.push({
        id: 'MTG-TAMP-D',
        name: 'Tampo Principal Oval - Lado Direito',
        length: W / 2,
        width: D,
        thickness: 38,
        quantity: 1,
        materialId: matId,
        category: 'tampo',
        edgeBanding: { l1: true, l2: true, w1: false, w2: true, thickness: 2 },
        pos3d: { x: W/4, y: H/2 - 19, z: 0 },
        size3d: { w: W/2, h: 38, d: D },
        explodeDir: { x: 0.6, y: 1.2, z: 0 }
      });

      // 3. ESTRUTURA VERTICAL - PÉS TIPO CAIXA CENTRAL (3 Column Supports)
      // Columns are made of 2 lateral plates + 2 front plates. Size ~300 x 400
      // Left Support Column
      parts.push({
        id: 'MTG-PE-LAT-1',
        name: 'Coluna de Apoio Lateral - Esquerda',
        length: H - 38,
        width: 400,
        thickness: 25,
        quantity: 2,
        materialId: 'mdf_grafite', // contrasting black columns is ultra executive
        category: 'structural',
        edgeBanding: { l1: true, l2: true, w1: false, w2: false, thickness: 1 },
        pos3d: { x: -W/3, y: -(19), z: 0 },
        size3d: { w: 300, h: H - 38, d: 400 },
        explodeDir: { x: -1.0, y: 0, z: -0.3 }
      });

      // Center Support Column (equipped with easy hatch door for routers)
      parts.push({
        id: 'MTG-PE-CEN',
        name: 'Coluna de Apoio Central (Passagem de Cabos)',
        length: H - 38,
        width: 400,
        thickness: 25,
        quantity: 2,
        materialId: 'mdf_grafite',
        category: 'structural',
        edgeBanding: { l1: true, l2: true, w1: false, w2: false, thickness: 1 },
        pos3d: { x: 0, y: -(19), z: 0 },
        size3d: { w: 380, h: H - 38, d: 400 },
        explodeDir: { x: 0, y: -0.5, z: 0.5 }
      });

      // Right Support Column
      parts.push({
        id: 'MTG-PE-LAT-2',
        name: 'Coluna de Apoio Lateral - Direita',
        length: H - 38,
        width: 400,
        thickness: 25,
        quantity: 2,
        materialId: 'mdf_grafite',
        category: 'structural',
        edgeBanding: { l1: true, l2: true, w1: false, w2: false, thickness: 1 },
        pos3d: { x: W/3, y: -(19), z: 0 },
        size3d: { w: 300, h: H - 38, d: 400 },
        explodeDir: { x: 1.0, y: 0, z: -0.3 }
      });

      // 4. CALHA ESTRUTURAL HORIZONTAL DE UNIÃO (MDF 18mm)
      // Acts as backbone connecting the 3 pedestals, plus acts as cable duct
      parts.push({
        id: 'MTG-TRAV-LONG',
        name: 'Longarina Estrutural de Travamento',
        length: W - 800,
        width: 154,
        thickness: 18,
        quantity: 2,
        materialId: 'mdf_grafite',
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: 0, y: H/4 - 40, z: 80 },
        size3d: { w: W - 800, h: 154, d: 18 },
        explodeDir: { x: 0, y: 0.4, z: 0.8 }
      });

      // 5. CAIXAS ELÉTRICAS DE EMBUTIR NO TAMPO (Acessórios)
      parts.push({
        id: 'MTG-CXEL-01',
        name: 'Caixa de Tomadas com Tampa Amortecida (Acessório)',
        length: 300,
        width: 120,
        thickness: 40, // depth
        quantity: 2,
        materialId: 'acessorio', // non wood
        category: 'acessorio',
        edgeBanding: { l1: false, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: -W/6, y: H/2 - 5, z: 0 },
        size3d: { w: 120, h: 4, d: 300 }, // top plate visual
        explodeDir: { x: 0, y: 1.6, z: 0 },
        colorOverride: '#94a3b8' // gray steel
      });

      return parts;
    },
    generateHardware: (parts, dims) => {
      return [
        { id: 'h_screw_4550', name: 'Parafuso Estrutural de União 4.5 x 50mm', quantity: 38, unit: 'un', unitPrice: 0.35, category: 'screws' },
        { id: 'h_screw_4020', name: 'Parafuso Especial de MDF 4.0 x 20mm', quantity: 42, unit: 'un', unitPrice: 0.20, category: 'screws' },
        { id: 'h_conector_ch', name: 'Chapa de Aço de Alinhamento e Junção de Tampos 150mm', quantity: 4, unit: 'un', unitPrice: 8.50, category: 'brackets' },
        { id: 'h_grom_box', name: 'Caixa de Conetividade em Alumínio Anodizado 30x12cm', quantity: 2, unit: 'un', unitPrice: 85.00, category: 'grommet' },
        { id: 'h_minifix', name: 'Kit Girofix para fixação invisible de sustentação', quantity: 24, unit: 'un', unitPrice: 1.80, category: 'brackets' },
        { id: 'h_feet_sap', name: 'Sapata Reguladora de Altura Articulada Pesada', quantity: 12, unit: 'un', unitPrice: 6.50, category: 'feet' }
      ];
    }
  },

  workstation_quad: {
    type: 'workstation_quad',
    name: 'Estação de Trabalho Quad (Estação de Trabalho Coletiva)',
    description: 'Estrutura ergonômica para quatros funcionários, disposta em layout face a face compartilhado. Inclui quatro tampos individuais de MDF 25mm com calhas de fiação, caixas de passagem de dados, um pilar divisor de privacidade acústico central revestido de tecido ou vidro jateado, e pés robustos de suporte.',
    minDimensions: { width: 2200, height: 1000, depth: 1200 },
    maxDimensions: { width: 3000, height: 1200, depth: 1600 },
    defaultDimensions: {
      width: 2400,
      height: 1100, // total partition divider height
      depth: 1400  // total back-to-back desk depth (700mm each workstation side)
    },
    generateParts: (dims, matId) => {
      const W = dims.width;
      const H = dims.height;
      const D = dims.depth;

      const pW = W / 2 - 10; // each individual tabletop width with gaps
      const pD = D / 2 - 25; // each individual tabletop depth incorporating cable gap

      const parts: Part[] = [];

      // 1. QUATRO TAMPOS INDIVIDUAIS (MDF 25mm)
      for (let xNum = 0; xNum < 2; xNum++) {
        const xSign = xNum === 0 ? -1 : 1;
        const xPos = xSign * (pW/2 + 5);

        for (let zNum = 0; zNum < 2; zNum++) {
          const zSign = zNum === 0 ? -1 : 1;
          const zPos = zSign * (pD/2 + 12.5);

          parts.push({
            id: `WST-TMP-X${xNum+1}Z${zNum+1}`,
            name: `Tampo Estação - Posição ${xNum === 0 ? 'Esq' : 'Dir'} ${zNum === 0 ? 'Frente' : 'Fundo'}`,
            length: pW,
            width: pD,
            thickness: 25,
            quantity: 1,
            materialId: matId,
            category: 'tampo',
            edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 2 },
            pos3d: { x: xPos, y: 750/2 - 12.5, z: zPos }, // Desk height fixed at standard 750mm ergonomics
            size3d: { w: pW, h: 25, d: pD },
            explodeDir: { x: xSign * 0.4, y: 1.2, z: zSign * 0.4 }
          });
        }
      }

      // 2. PAINEL DIVISOR ACÚSTICO CENTRAL CRUCIFORME (MDF 18mm ou Tecido)
      // Long divider in the center along the width
      parts.push({
        id: 'WST-DIV-LONG',
        name: 'Biombo Divisor Acústico Longo Central',
        length: W - 100,
        width: 350, // screens protrudes 350mm above table
        thickness: 18,
        quantity: 1,
        materialId: 'mdf_grafite', // default graphite
        category: 'fechamento',
        edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 1 },
        pos3d: { x: 0, y: 750 - 50, z: 0 }, // resting in the center
        size3d: { w: W - 100, h: 350, d: 18 },
        explodeDir: { x: 0, y: 1.6, z: 0 },
        colorOverride: '#3b82f6' // beautiful blue accent color simulation for fabric
      });

      // Transversal short dividers (Separates Left and Right workspace)
      parts.push({
        id: 'WST-DIV-TRANS-1',
        name: 'Painel Separador Transversal - Esquerdo',
        length: D - 100,
        width: 350,
        thickness: 18,
        quantity: 1,
        materialId: 'mdf_grafite',
        category: 'fechamento',
        edgeBanding: { l1: true, l2: true, w1: true, w2: true, thickness: 1 },
        pos3d: { x: -30, y: 750 - 50, z: 0 },
        size3d: { w: 18, h: 350, d: D - 100 },
        explodeDir: { x: -0.6, y: 1.6, z: 0 },
        colorOverride: '#3b82f6'
      });

      // 3. ESTRUTURA METÁLICA / MDF DE SUPORTE DOS PÉS E CAIXAS DE FIAÇÃO (Laterais)
      // Two massive side MDF panel supports (Legs) W=D, H=725
      parts.push({
        id: 'WST-PE-LAT-E',
        name: 'Lateral Pé de Sustentação - Esquerda',
        length: 725,
        width: D - 100,
        thickness: 25,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: true, w2: true, thickness: 2 },
        pos3d: { x: -W/2 + 25, y: -12.5, z: 0 },
        size3d: { w: 25, h: 725, d: D - 100 },
        explodeDir: { x: -1.3, y: 0, z: 0 }
      });

      parts.push({
        id: 'WST-PE-LAT-D',
        name: 'Lateral Pé de Sustentação - Direita',
        length: 725,
        width: D - 100,
        thickness: 25,
        quantity: 1,
        materialId: matId,
        category: 'structural',
        edgeBanding: { l1: true, l2: false, w1: true, w2: true, thickness: 2 },
        pos3d: { x: W/2 - 25, y: -12.5, z: 0 },
        size3d: { w: 25, h: 725, d: D - 100 },
        explodeDir: { x: 1.3, y: 0, z: 0 }
      });

      // Support center column beneath
      parts.push({
        id: 'WST-PE-CEN',
        name: 'Coluna de Sustentação Central com Calha de Fiação',
        length: 725,
        width: 300,
        thickness: 25,
        quantity: 1,
        materialId: 'mdf_grafite',
        category: 'structural',
        edgeBanding: { l1: true, l2: true, w1: false, w2: false, thickness: 1 },
        pos3d: { x: 0, y: -12.5, z: 0 },
        size3d: { w: 300, h: 725, d: 200 },
        explodeDir: { x: 0, y: -0.4, z: -0.6 }
      });

      // 4. CALHAS DE FIAÇÃO E CABLE TRAY (MDF 15mm)
      parts.push({
        id: 'WST-CALHA-CABO',
        name: 'Fundo da Calha de Integração Elétrica',
        length: W - 400,
        width: 250,
        thickness: 15,
        quantity: 1,
        materialId: 'mdf_branco',
        category: 'structural',
        edgeBanding: { l1: false, l2: false, w1: false, w2: false, thickness: 1 },
        pos3d: { x: 0, y: 50, z: 0 },
        size3d: { w: W - 400, h: 15, d: 250 },
        explodeDir: { x: 0, y: -0.8, z: 0 }
      });

      return parts;
    },
    generateHardware: (parts, dims) => {
      return [
        { id: 'h_screw_4550', name: 'Parafuso de União Cabeça Chata 4.5 x 50mm', quantity: 28, unit: 'un', unitPrice: 0.35, category: 'screws' },
        { id: 'h_screw_3514', name: 'Parafuso Cabeça Chata 3.5 x 14mm', quantity: 44, unit: 'un', unitPrice: 0.15, category: 'screws' },
        { id: 'h_grommet_hole', name: 'Passa Cabos Retangular Basculante Plástico Preto 160x80mm', quantity: 4, unit: 'un', unitPrice: 18.20, category: 'grommet' },
        { id: 'h_bracket_acous', name: 'Garra de Fixação em Alumínio para Biombo de Divisão', quantity: 6, unit: 'un', unitPrice: 38.00, category: 'brackets' },
        { id: 'h_minifix', name: 'Kit Girofix para fixação invisible de sustentação estrutural', quantity: 18, unit: 'un', unitPrice: 1.80, category: 'brackets' },
        { id: 'h_feet_heavy', name: 'Sapatas Especial Niveladoras Reguladoras Plásticas', quantity: 8, unit: 'un', unitPrice: 4.50, category: 'feet' }
      ];
    }
  }
};

// Calculations Helper functions
export function calculateEdgeTapeMeters(parts: Part[]): { thickness1mm: number; thickness2mm: number } {
  let thickness1mm = 0;
  let thickness2mm = 0;

  parts.forEach(part => {
    const { length, width, quantity, edgeBanding } = part;
    const thickness = edgeBanding.thickness;

    // Convert dimensions from mm to meters
    const lengthM = length / 1000;
    const widthM = width / 1000;

    let totalEdgeOfThisPart = 0;
    if (edgeBanding.l1) totalEdgeOfThisPart += lengthM;
    if (edgeBanding.l2) totalEdgeOfThisPart += lengthM;
    if (edgeBanding.w1) totalEdgeOfThisPart += widthM;
    if (edgeBanding.w2) totalEdgeOfThisPart += widthM;

    // Apply multiplier
    const totalPartMeters = totalEdgeOfThisPart * quantity;
    if (thickness === 1) {
      thickness1mm += totalPartMeters;
    } else {
      thickness2mm += totalPartMeters;
    }
  });

  // Adding standard 10% safety margin for wastage in woodworking
  return {
    thickness1mm: parseFloat((thickness1mm * 1.1).toFixed(2)),
    thickness2mm: parseFloat((thickness2mm * 1.1).toFixed(2))
  };
}

export function calculateMdfBoards(parts: Part[]): {
  byMaterialIdM2: Record<string, number>;
  byMaterialIdBoards: Record<string, number>;
} {
  const byMaterialIdM2: Record<string, number> = {};
  const byMaterialIdBoards: Record<string, number> = {};

  parts.forEach(part => {
    if (part.category === 'acessorio') return; // skip accessories
    
    const { length, width, quantity, materialId } = part;
    
    // Convert to m2
    const areaM2OfOnePiece = (length * width) / 1000000;
    const totalAreaM2 = areaM2OfOnePiece * quantity;

    if (!byMaterialIdM2[materialId]) {
      byMaterialIdM2[materialId] = 0;
    }
    byMaterialIdM2[materialId] += totalAreaM2;
  });

  // Convert m2 area to physical MDF sheets/boards
  // MDF cutting patterns have kerf size (2-4mm blade) + safety margins.
  // We use a realistic 1.25 load factor (80% yield) to calculate actual boards needed.
  // But minimum of 1 board per material type being used!
  Object.keys(byMaterialIdM2).forEach(matId => {
    const m2 = byMaterialIdM2[matId];
    const rawBoards = m2 * 1.25 / BOARD_AREA_M2;
    // Standard rounding: ceiling of rawBoards for order purchasing, but at least 1 board if m2 > 0
    byMaterialIdBoards[matId] = m2 > 0 ? Math.max(1, Math.ceil(rawBoards)) : 0;
    
    // Round m2 decimals
    byMaterialIdM2[matId] = parseFloat(m2.toFixed(3));
  });

  return { byMaterialIdM2, byMaterialIdBoards };
}
