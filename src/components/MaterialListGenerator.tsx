/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  FileSpreadsheet, 
  Search, 
  Download, 
  Copy, 
  ClipboardCheck,
  Info,
  Layers,
  Wrench
} from 'lucide-react';
import { Part, HardwareItem, MdfColor } from '../types';
import { MATERIALS, calculateEdgeTapeMeters, calculateMdfBoards } from '../data';

interface MaterialListGeneratorProps {
  parts: Part[];
  hardware: HardwareItem[];
  selectedMaterial: MdfColor;
  onSelectPart: (id: string | null) => void;
  selectedPartId: string | null;
}

export default function MaterialListGenerator({
  parts,
  hardware,
  selectedMaterial,
  onSelectPart,
  selectedPartId,
}: MaterialListGeneratorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [copiedText, setCopiedText] = useState(false);
  const [showHardware, setShowHardware] = useState(false);

  // 1. Calculations
  const edgeTape = useMemo(() => calculateEdgeTapeMeters(parts), [parts]);
  const boardsInfo = useMemo(() => calculateMdfBoards(parts), [parts]);

  // Filter parts list
  const filteredParts = useMemo(() => {
    return parts.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.id.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [parts, searchQuery, categoryFilter]);

  // Copy Cutting List to Clipboard
  const handleCopyClipboardList = () => {
    let text = "CÓDIGO\tPEÇA\tCOMPRIMENTO(mm)\tLARGURA(mm)\tESPESSURA(mm)\tQTD\tFITA DE BORDA\tMATERIAL\n";
    parts.forEach(p => {
      const edgeDesc = `${p.edgeBanding.thickness}mm (${[
        p.edgeBanding.l1 ? 'Comp1' : '',
        p.edgeBanding.l2 ? 'Comp2' : '',
        p.edgeBanding.w1 ? 'Larg1' : '',
        p.edgeBanding.w2 ? 'Larg2' : ''
      ].filter(Boolean).join(',') || 'Nenhum'})`;
      
      const matName = MATERIALS.find(m => m.id === p.materialId)?.name || 'MDF Branco';
      text += `${p.id}\t${p.name}\t${p.length}\t${p.width}\t${p.thickness}\t${p.quantity}\t${edgeDesc}\t${matName}\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  // Export CSV
  const handleDownloadCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Codigo;Peca;Comprimento (mm);Largura (mm);Espessura (mm);Quantidade;Fita Borda Espessura (mm);Material\n";
    
    parts.forEach(p => {
      const matName = MATERIALS.find(m => m.id === p.materialId)?.name || 'MDF Branco';
      csvContent += `${p.id};${p.name};${p.length};${p.width};${p.thickness};${p.quantity};${p.edgeBanding.thickness};${matName}\n`;
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "plano_de_corte.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
      {/* Header section with summary stats */}
      <div className="bg-slate-50 border-b border-slate-100 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 font-sans leading-none">
            <FileSpreadsheet className="w-4.5 h-4.5 text-blue-600" />
            Lista Básica de Materiais
          </h3>
          <span className="text-[11px] font-mono font-bold text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">
            {parts.reduce((sum, p) => sum + p.quantity, 0)} Peças Totais
          </span>
        </div>

        {/* Dynamic Board Consumables info optimized for mobile */}
        <div className="grid grid-cols-2 gap-2 mt-3 text-[11px] font-medium text-slate-600">
          <div className="bg-white rounded-xl p-2.5 border border-slate-100 flex flex-col gap-1">
            <span className="text-slate-400 text-[9px] font-mono uppercase block">Chapas MDF</span>
            <span className="text-slate-900 font-bold font-mono">
              {Object.keys(boardsInfo.byMaterialIdBoards).reduce((acc, key) => acc + (boardsInfo.byMaterialIdBoards[key] || 0), 0)} un estimadas
            </span>
            <span className="text-slate-400 text-[9px]">
              {Object.keys(boardsInfo.byMaterialIdM2).reduce((acc, key) => acc + (boardsInfo.byMaterialIdM2[key] || 0), 0).toFixed(2)} m² total de área
            </span>
          </div>

          <div className="bg-white rounded-xl p-2.5 border border-slate-100 flex flex-col gap-1">
            <span className="text-slate-400 text-[9px] font-mono uppercase block">Fita de Borda</span>
            <span className="text-slate-900 font-bold font-mono">
              {(edgeTape.thickness1mm + edgeTape.thickness2mm).toFixed(1)}m necessários
            </span>
            <span className="text-slate-400 text-[9px]">
              1mm: {edgeTape.thickness1mm}m | 2mm: {edgeTape.thickness2mm}m
            </span>
          </div>
        </div>
      </div>

      {/* Main interactive controls */}
      <div className="p-4 flex flex-col gap-3">
        {/* Search & Filters */}
        <div className="flex flex-col gap-2">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 absolute left-3 text-slate-400 pointer-events-none" />
            <input
              id="partsSearch"
              type="text"
              placeholder="Pesquisar peça..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>

          <div className="flex gap-2">
            <select
              id="categorySelect"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="flex-1 text-xs border border-slate-200 rounded-xl px-2 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-600 font-medium"
            >
              <option value="all">Todas</option>
              <option value="tampo">Tampos</option>
              <option value="structural">Estruturas / Laterais</option>
              <option value="fechamento">Frentes / Portas</option>
              <option value="gaveta">Gavetas</option>
              <option value="fundo">Fundos (MDF 6mm)</option>
            </select>

            <button
              onClick={handleCopyClipboardList}
              className="px-3 py-2 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 text-slate-700"
            >
              {copiedText ? (
                <ClipboardCheck className="w-3.5 h-3.5 text-green-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>Copiar</span>
            </button>

            <button
              onClick={handleDownloadCSV}
              className="px-3 py-2 bg-blue-50 border border-blue-100 hover:bg-blue-100 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 text-blue-700"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Mobile-First Interactive Card List */}
        <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
          {filteredParts.length === 0 ? (
            <p className="text-center py-6 text-slate-400 text-xs font-medium">Nenhuma peça correspondente.</p>
          ) : (
            filteredParts.map((p) => {
              const isSelected = p.id === selectedPartId;
              const mat = MATERIALS.find(m => m.id === p.materialId);
              return (
                <div
                  key={p.id}
                  onClick={() => onSelectPart(p.id === selectedPartId ? null : p.id)}
                  className={`p-3 rounded-xl border transition-all duration-200 cursor-pointer text-left flex flex-col gap-1.5 ${
                    isSelected 
                      ? 'bg-amber-500/10 border-amber-500 ring-2 ring-amber-500/20 shadow-sm' 
                      : 'bg-white border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                        {p.id}
                      </span>
                      <h4 className="font-semibold text-slate-800 text-xs">{p.name}</h4>
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-500">
                      Qtd: <strong className="text-slate-950 font-bold">{p.quantity}</strong>
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-600 pt-0.5 border-t border-slate-100/60 font-mono">
                    <div className="flex items-center gap-1 font-bold text-slate-900 bg-slate-50 px-2 py-1 rounded-lg">
                      <span>{p.length}</span>
                      <span className="text-slate-400 font-normal">x</span>
                      <span>{p.width}</span>
                      <span className="text-slate-400 font-normal">x</span>
                      <span className="text-slate-400 font-normal">{p.thickness}mm</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className={`w-2 h-2 rounded-full border border-slate-200 ${mat?.textureTint}`} />
                      <span className="text-slate-500 text-[10px] leading-none shrink-0 truncate max-w-[80px]">
                        {mat ? mat.name.replace('MDF ', '') : 'Branco'}
                      </span>
                    </div>
                  </div>

                  {/* Edge Tape specs on sub-line */}
                  <div className="flex items-center justify-between text-[9px] text-slate-400 bg-slate-50/50 py-1 px-1.5 rounded-md font-mono mt-0.5">
                    <span>Fita de {p.edgeBanding.thickness}mm</span>
                    <span className="text-slate-500">
                      {[
                        p.edgeBanding.l1 ? 'Comp1' : '',
                        p.edgeBanding.l2 ? 'Comp2' : '',
                        p.edgeBanding.w1 ? 'Larg1' : '',
                        p.edgeBanding.w2 ? 'Larg2' : ''
                      ].filter(Boolean).join(', ') || 'Nenhum topo'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <p className="text-[10px] text-slate-400 leading-snug">
          * Toque em qualquer peça para localizá-la e visualizá-la graficamente no modelo 3D superior.
        </p>

        {/* Compact Toggleable Hardware section */}
        <div className="mt-2 border-t border-slate-150 pt-3">
          <button
            onClick={() => setShowHardware(!showHardware)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-slate-950 transition py-1.5 focus:outline-none"
          >
            <span className="flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-slate-500" />
              Ver Kit de Ferragens Básicas ({hardware.length})
            </span>
            <span className="text-slate-400 text-lg font-mono leading-none">{showHardware ? '−' : '+'}</span>
          </button>

          {showHardware && (
            <div className="mt-2 flex flex-col gap-1.5 max-h-[180px] overflow-y-auto bg-slate-50 p-2.5 rounded-xl border border-dotted border-slate-200 animate-fadeIn text-[11px] font-medium">
              {hardware.map((item) => (
                <div key={item.id} className="flex justify-between items-center py-1 border-b border-white last:border-0">
                  <span className="text-slate-700">{item.name}</span>
                  <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-100 text-slate-800 font-bold shadow-sm">
                    {item.quantity} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
