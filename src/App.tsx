/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import { 
  Compass, 
  Settings, 
  Layers, 
  Ruler,
  Award,
  Eye,
  Undo2,
  ChevronLeft,
  ChevronRight,
  User,
  Phone,
  Mail,
  Lock,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  AlertCircle,
  QrCode,
  LogOut
} from 'lucide-react';
import { ProjectDimensions, FurnitureType, Part, HardwareItem, MdfColor } from './types';
import { FURNITURE_TEMPLATES, MATERIALS, calculateEdgeTapeMeters, calculateMdfBoards } from './data';
import ThreeDimensionalViewer from './components/ThreeDimensionalViewer';
import MaterialListGenerator from './components/MaterialListGenerator';

export default function App() {
  // Onboarding registration state flow
  const [userRegistered, setUserRegistered] = useState<boolean>(() => {
    return localStorage.getItem('proplane_registered') === 'true';
  });
  const [userVerified, setUserVerified] = useState<boolean>(() => {
    return localStorage.getItem('proplane_verified') === 'true';
  });
  const [flowStep, setFlowStep] = useState<'register' | 'pix' | 'verifying' | 'app'>(() => {
    if (localStorage.getItem('proplane_verified') === 'true') {
      return 'app';
    } else if (localStorage.getItem('proplane_registered') === 'true') {
      return 'pix';
    }
    return 'register';
  });

  // Form states
  const [nome, setNome] = useState(() => localStorage.getItem('proplane_nome') || '');
  const [numero, setNumero] = useState(() => localStorage.getItem('proplane_numero') || '');
  const [email, setEmail] = useState(() => localStorage.getItem('proplane_email') || '');
  const [senha, setSenha] = useState(() => localStorage.getItem('proplane_senha') || '');
  const [formError, setFormError] = useState('');

  // Copy Pix State
  const [copiedPix, setCopiedPix] = useState(false);

  // Verification stage message state (simulating real backend response check)
  const [verificationIndex, setVerificationIndex] = useState(0);
  const verificationSteps = useMemo(() => [
    "Iniciando canais de verificação segura...",
    `Buscando transferência de R$ 1,49 em nome de: ${nome || 'usuário'}...`,
    "Acessando sistema clearing do Banco Central...",
    `Confirmando recebimento na chave CPF (891.756.389-91, Ivan Pereira)...`,
    "Sucesso! Pix validado e liberado."
  ], [nome]);

  // Handle fake verification process
  React.useEffect(() => {
    if (flowStep !== 'verifying') return;
    
    setVerificationIndex(0);
    
    // Increment steps periodically
    const timer1 = setTimeout(() => setVerificationIndex(1), 1200);
    const timer2 = setTimeout(() => setVerificationIndex(2), 2600);
    const timer3 = setTimeout(() => setVerificationIndex(3), 4200);
    const timer4 = setTimeout(() => setVerificationIndex(4), 5400);
    
    // Complete verification
    const timerComplete = setTimeout(() => {
      localStorage.setItem('proplane_verified', 'true');
      setUserVerified(true);
      setFlowStep('app');
    }, 6600);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timerComplete);
    };
  }, [flowStep]);

  const handleCopyPix = () => {
    navigator.clipboard.writeText("891.756.389-91");
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2000);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !numero.trim() || !email.trim() || !senha.trim()) {
      setFormError("Por favor, preencha todos os campos do formulário.");
      return;
    }
    if (nome.trim().length < 3) {
      setFormError("O nome completo deve conter pelo menos 3 caracteres.");
      return;
    }
    if (numero.trim().length < 8) {
      setFormError("O número de telefone deve conter pelo menos 8 dígitos.");
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setFormError("Por favor, insira um e-mail válido.");
      return;
    }
    if (senha.length < 4) {
      setFormError("A senha deve conter no mínimo 4 caracteres.");
      return;
    }

    setFormError("");
    localStorage.setItem('proplane_nome', nome);
    localStorage.setItem('proplane_numero', numero);
    localStorage.setItem('proplane_email', email);
    localStorage.setItem('proplane_senha', senha);
    localStorage.setItem('proplane_registered', 'true');
    setUserRegistered(true);
    setFlowStep('pix');
  };

  const handleLogout = () => {
    localStorage.removeItem('proplane_registered');
    localStorage.removeItem('proplane_verified');
    localStorage.removeItem('proplane_nome');
    localStorage.removeItem('proplane_numero');
    localStorage.removeItem('proplane_email');
    localStorage.removeItem('proplane_senha');
    setUserRegistered(false);
    setUserVerified(false);
    setFlowStep('register');
    setNome('');
    setNumero('');
    setEmail('');
    setSenha('');
  };

  // 1. Core State
  const [selectedType, setSelectedType] = useState<FurnitureType>('desk_l');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('mdf_carvalho');
  
  // Viewer-specific State
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [showDimensions, setShowDimensions] = useState<boolean>(true);

  // Ref and methods for horizontal scroll
  const chooseFurnitureRef = useRef<HTMLDivElement>(null);
  const scrollFurnitureLeft = () => {
    if (chooseFurnitureRef.current) {
      chooseFurnitureRef.current.scrollBy({ left: -200, behavior: 'smooth' });
    }
  };
  const scrollFurnitureRight = () => {
    if (chooseFurnitureRef.current) {
      chooseFurnitureRef.current.scrollBy({ left: 200, behavior: 'smooth' });
    }
  };

  // Dynamic dimensions based on default values of templates
  const template = FURNITURE_TEMPLATES[selectedType];
  const [dimensions, setDimensions] = useState<ProjectDimensions>({
    width: template.defaultDimensions.width,
    height: template.defaultDimensions.height,
    depth: template.defaultDimensions.depth,
    auxWidth: template.defaultDimensions.auxWidth,
    auxDepth: template.defaultDimensions.auxDepth,
  });

  // Whenever selected type change, load defaults
  const handleTypeChange = (type: FurnitureType) => {
    setSelectedType(type);
    setSelectedPartId(null);
    setExplodeFactor(0);
    const defaults = FURNITURE_TEMPLATES[type].defaultDimensions;
    setDimensions({
      width: defaults.width,
      height: defaults.height,
      depth: defaults.depth,
      auxWidth: defaults.auxWidth,
      auxDepth: defaults.auxDepth,
    });
  };

  // Dimensions adjustment handlers
  const handleDimChange = (field: keyof ProjectDimensions, val: number) => {
    setDimensions(prev => ({
      ...prev,
      [field]: val
    }));
  };

  // 2. Computed Variables
  const selectedMaterial = useMemo(() => {
    return MATERIALS.find(m => m.id === selectedMaterialId) || MATERIALS[0];
  }, [selectedMaterialId]);

  // Generate MDF parts based on formulas
  const generatedParts = useMemo(() => {
    return template.generateParts(dimensions, selectedMaterialId);
  }, [selectedType, dimensions, selectedMaterialId]);

  // Generate hardware list based on parts and formulas
  const generatedHardware = useMemo(() => {
    return template.generateHardware(generatedParts, dimensions);
  }, [selectedType, generatedParts, dimensions]);

  // Render onboarding/paywall screen if flowStep !== 'app'
  if (flowStep !== 'app') {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-950 flex flex-col items-center justify-center font-sans antialiased p-4">
        {flowStep === 'register' && (
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden animate-fadeIn">
            <div className="p-6 border-b border-slate-100 bg-slate-50 text-center">
              {/* Custom Blueprint Isometric logo matching prompt attachment */}
              <svg viewBox="0 0 512 512" className="w-20 h-20 mx-auto mb-3 text-slate-900 drop-shadow-sm" fill="currentColor">
                {/* Outer Rounded Square Frame with thick stroke */}
                <rect x="76" y="76" width="360" height="360" rx="72" fill="none" stroke="currentColor" strokeWidth="20" />
                
                {/* Isometric Hexagon / Cube shape (Top Right) */}
                <g stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none">
                  <polygon points="360,115 395,135 395,175 360,195 325,175 325,135" />
                  <line x1="360" y1="155" x2="360" y2="115" />
                  <line x1="360" y1="155" x2="395" y2="175" />
                  <line x1="360" y1="155" x2="325" y2="175" />
                </g>

                {/* Blueprint roll / cylinder scroll on the lower-left */}
                <path d="M140,314 C120,314 100,323 100,340 C100,357 122,366 140,366 C158,366 166,355 166,346 C166,334 150,328 140,328 C130,328 124,334 126,340" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
                
                {/* Blueprint sheet expanding rightwards */}
                <path d="M152,364 L295,416 L435,312 L245,282" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />

                {/* Perspective lines for blueprint layout grids */}
                <path d="M190,345 L335,296 M220,378 L370,314 M228,322 L268,394 M285,306 L335,378" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.4" />

                {/* Central Tall Building / Shelf module */}
                {/* Left shadow wall */}
                <polygon points="256,125 190,165 190,265 256,220" fill="currentColor" />
                {/* Right wall (light face) */}
                <polygon points="256,125 310,155 310,245 256,220" fill="currentColor" stroke="white" strokeWidth="4" strokeLinejoin="round" />
                {/* Windows on light face of the central building */}
                <g fill="white">
                  <polygon points="266,150 282,159 282,168 266,159" />
                  <polygon points="266,175 282,184 282,193 266,184" />
                  <polygon points="266,200 282,209 282,218 266,209" />
                  
                  <polygon points="288,162 302,169 302,178 288,171" />
                  <polygon points="288,187 302,194 302,203 288,196" />
                </g>

                {/* Shorter building on the left */}
                <polygon points="190,205 130,230 130,315 190,285" fill="currentColor" stroke="white" strokeWidth="4" strokeLinejoin="round" />
                {/* Modern horizontal grids/louvers */}
                <g fill="white">
                  <polygon points="140,245 180,228 180,233 140,250" />
                  <polygon points="140,257 180,240 180,245 140,262" />
                  <polygon points="140,269 180,252 180,257 140,274" />
                  <polygon points="140,281 180,264 180,269 140,286" />
                </g>

                {/* Shorter building on the right */}
                <polygon points="310,200 260,225 260,295 310,270" fill="currentColor" /> 
                <polygon points="310,200 380,235 380,310 310,270" fill="currentColor" stroke="white" strokeWidth="4" strokeLinejoin="round" /> 
                {/* Windows on the right face of the right building */}
                <g fill="white">
                  <polygon points="320,233 338,242 338,251 320,242" />
                  <polygon points="346,246 364,255 364,264 346,255" />
                  {/* Styled entry door */}
                  <polygon points="340,272 360,282 360,302 340,292" />
                </g>
              </svg>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">ProPlane 3D</h2>
              <p className="text-xs text-slate-500 mt-1">
                Cadastre-se para acessar o visualizador de móveis e lista de materiais.
              </p>
            </div>

            <form onSubmit={handleRegisterSubmit} className="p-6 flex flex-col gap-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-100 text-red-700 rounded-xl text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-semibold leading-normal">{formError}</span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold font-mono tracking-wider text-slate-400 uppercase">
                  Nome Completo
                </label>
                <div className="relative flex items-center">
                  <User className="absolute left-3 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Ex: Ivan Pereira"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    className="w-full text-xs pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold font-mono tracking-wider text-slate-400 uppercase">
                  WhatsApp / Celular
                </label>
                <div className="relative flex items-center">
                  <Phone className="absolute left-3 w-4 h-4 text-slate-400 animate-pulse-slow" />
                  <input
                    type="tel"
                    placeholder="Ex: (11) 99999-9999"
                    value={numero}
                    onChange={(e) => setNumero(e.target.value)}
                    className="w-full text-xs pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold font-mono tracking-wider text-slate-400 uppercase">
                  Email de Acesso
                </label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-3 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    placeholder="Ex: seuemail@provedor.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    required
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold font-mono tracking-wider text-slate-400 uppercase">
                  Crie uma Senha
                </label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-3 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    placeholder="Mínimo de 4 caracteres"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    className="w-full text-xs pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-xs font-bold transition duration-200 shadow-md active:scale-95"
              >
                Cadastrar e Continuar →
              </button>
            </form>
          </div>
        )}

        {flowStep === 'pix' && (
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden animate-fadeIn">
            <div className="p-6 border-b border-slate-100 bg-slate-50 text-center">
              <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center text-white mx-auto shadow-md mb-3">
                <QrCode className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Verificação PIX Requerida</h2>
              <p className="text-xs text-slate-500 mt-1">
                Ativação única de interesse para liberação dos servidores
              </p>
            </div>

            <div className="p-6 flex flex-col gap-4">
              {/* Info Notification Card */}
              <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex items-start gap-3 text-left">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-[11px] text-slate-600 leading-relaxed font-medium">
                  <strong className="text-slate-900 font-bold block mb-0.5">Filtro de Interesse de Usuários</strong>
                  Para cobrir os custos de renderização 3D e garantir que apenas pessoas de fato interessadas utilizem os servidores, solicitamos uma taxa simples de verificação no valor de <strong className="text-slate-900 font-bold bg-amber-100 px-1 rounded font-mono text-[11px]">R$ 1,49</strong>.
                </div>
              </div>

              {/* PIX instructions box */}
              <div className="border border-dashed border-slate-250 bg-slate-50/50 rounded-2xl p-4 flex flex-col gap-3">
                <span className="text-[10px] font-bold font-mono tracking-wider text-slate-400 uppercase text-center block">
                  Informações para Transferência Pix
                </span>

                <div className="flex flex-col gap-2 text-xs font-semibold font-mono text-slate-700">
                  <div className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-slate-100 text-left">
                    <span className="text-slate-400 text-[10px]">Valor:</span>
                    <span className="text-emerald-700 font-extrabold text-[13px]">R$ 1,49</span>
                  </div>

                  <div className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-slate-100 text-left">
                    <span className="text-slate-400 text-[10px]">Chave CPF:</span>
                    <span className="text-slate-900 font-bold text-[11px]">891.756.389-91</span>
                  </div>

                  <div className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-slate-100 text-left">
                    <span className="text-slate-400 text-[10px]">Beneficiário:</span>
                    <span className="text-slate-900 font-bold text-[11px]">Ivan Pereira</span>
                  </div>

                  <div className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-slate-100 text-left">
                    <span className="text-slate-400 text-[10px]">Descrição:</span>
                    <span className="text-slate-500 font-medium text-[10px]">Desenvolvedor ProPlane 3D</span>
                  </div>
                </div>

                {/* Copies PIX key */}
                <button
                  type="button"
                  onClick={handleCopyPix}
                  className="w-full border border-blue-200 bg-blue-50/65 hover:bg-blue-100 hover:border-blue-300 text-blue-700 text-xs font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition duration-200 active:scale-95 cursor-pointer"
                >
                  {copiedPix ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Chave CPF Copiada!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-blue-600" />
                      <span>Copiar Chave CPF Pix</span>
                    </>
                  )}
                </button>
              </div>

              {/* Main Button */}
              <button
                type="button"
                onClick={() => setFlowStep('verifying')}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl text-xs font-extrabold tracking-wide shadow-md transition duration-205 active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Já verifiquei / Realizei o Pix</span>
              </button>

              {/* Reset link */}
              <button
                type="button"
                onClick={() => setFlowStep('register')}
                className="text-slate-400 hover:text-slate-600 text-[11px] font-semibold text-center underline bg-transparent border-0 focus:outline-none cursor-pointer"
              >
                Alterar dados de cadastro
              </button>
            </div>
          </div>
        )}

        {flowStep === 'verifying' && (
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-8 text-center flex flex-col items-center justify-center gap-6 animate-pulse-slow">
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-4 border-slate-100 border-t-emerald-600 animate-spin" />
              <ShieldCheck className="w-7 h-7 text-emerald-600 absolute animate-pulse-slow" />
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                Processando Registro de Interesse
              </h3>
              <p className="text-xs text-slate-400 max-w-[250px] mx-auto leading-relaxed">
                Aguardando a confirmação da transação de verificação de R$ 1,49...
              </p>
            </div>

            {/* List of Simulated steps */}
            <div className="w-full flex flex-col gap-2.5 bg-slate-50 p-4 rounded-xl border border-dotted border-slate-200 text-left">
              {verificationSteps.map((step, idx) => {
                const isCompleted = idx < verificationIndex;
                const isCurrent = idx === verificationIndex;

                let icon = <div className="w-1.5 h-1.5 bg-slate-200 rounded-full shrink-0" />;
                let textClass = "text-slate-350 text-[11px] font-medium";

                if (isCompleted) {
                  icon = <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />;
                  textClass = "text-slate-500 font-medium text-[11px] line-through";
                } else if (isCurrent) {
                  icon = <Loader2 className="w-3.5 h-3.5 text-blue-600 shrink-0 animate-spin" />;
                  textClass = "text-slate-900 font-semibold text-[11px]";
                }

                return (
                  <div key={idx} className="flex items-center gap-2.5 min-h-[16px]">
                    <div className="w-4 h-4 flex items-center justify-center select-none">{icon}</div>
                    <span className={textClass}>{step}</span>
                  </div>
                );
              })}
            </div>

            <span className="text-[10px] text-slate-400 font-mono italic">
              Tempo restante estimado: {7 - verificationIndex * 1.5 < 1 ? 1 : Math.round(7 - verificationIndex * 1.5)}s
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950 flex flex-col font-sans antialiased selection:bg-blue-100">
      
      {/* 1. Header Area - Extremely Simple & Sleek (Mobile Friendly) */}
      <header className="bg-white border-b border-slate-100 px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div>
            <h1 className="text-sm font-bold text-slate-900 tracking-tight leading-none">
              ProPlane 3D
            </h1>
            <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Marcenaria Mobile</p>
          </div>
        </div>

        {/* Selected Finish badge */}
        <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-100">
          <span className={`w-2 h-2 rounded-full border border-slate-200 ${selectedMaterial.textureTint}`} />
          <span className="text-[9px] font-mono font-bold text-slate-700 uppercase">
            {selectedMaterial.namePt}
          </span>
        </div>
      </header>

      {/* 2. Main Studio Workspace Layout - Streamlined Single Stack for 100% Mobile View */}
      <main className="flex-1 max-w-md w-full mx-auto p-3 flex flex-col gap-4">
        
        {/* A. 3D Viewer module */}
        <section className="relative h-[310px] w-full rounded-2xl overflow-hidden border border-slate-200/85 shadow-sm bg-white">
          <ThreeDimensionalViewer
            parts={generatedParts}
            dimensions={dimensions}
            selectedPartId={selectedPartId}
            onSelectPart={setSelectedPartId}
            explodeFactor={explodeFactor}
            onExplodeChange={setExplodeFactor}
            selectedMaterial={selectedMaterial}
            showDimensions={showDimensions}
            onShowDimensionsToggle={setShowDimensions}
          />

          {/* Quick Selection reset if a part is focused */}
          {selectedPartId && (
            <button
              onClick={() => setSelectedPartId(null)}
              className="absolute top-3 left-3 bg-slate-900/90 text-white text-[10px] uppercase font-bold tracking-wider px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 shadow backdrop-blur-xs transition active:scale-95 z-10 hover:bg-slate-900"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Ver Tudo
            </button>
          )}
        </section>

        {/* B. Preset Furniture Selection (Touch-friendly horizontal scrollbar with manual controls) */}
        <section className="bg-white rounded-2xl border border-slate-1.5/70 p-3.5 shadow-xs flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold font-mono uppercase text-slate-400 tracking-wider flex items-center gap-1 justify-start">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              1. Escolher Móvel
            </span>
          </div>
          
          <div className="relative flex items-center gap-1.5">
            {/* Scroll Left Button */}
            <button
              onClick={scrollFurnitureLeft}
              className="p-1 px-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 transition active:scale-90 flex items-center justify-center shrink-0"
              title="Rolar para esquerda"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Scrollable Row */}
            <div 
              ref={chooseFurnitureRef}
              className="flex-1 flex gap-2 overflow-x-auto pb-1.5 scrollbar-none snap-x touch-pan-x scroll-smooth"
            >
              {(Object.keys(FURNITURE_TEMPLATES) as FurnitureType[]).map((type) => {
                const item = FURNITURE_TEMPLATES[type];
                const isSelected = selectedType === type;
                return (
                  <button
                    key={type}
                    onClick={() => handleTypeChange(type)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold text-slate-700 whitespace-nowrap transition snap-start flex-shrink-0 border ${
                      isSelected 
                        ? 'border-blue-600 bg-blue-50/20 text-blue-900 font-bold ring-1 ring-blue-600/35' 
                        : 'border-slate-150 hover:bg-slate-50/70 text-slate-600'
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>

            {/* Scroll Right Button */}
            <button
              onClick={scrollFurnitureRight}
              className="p-1 px-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 transition active:scale-90 flex items-center justify-center shrink-0"
              title="Rolar para direita"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* C. Dimensions Adjuster Card */}
        <section className="bg-white rounded-2xl border border-slate-1.5/70 p-4 shadow-xs flex flex-col gap-4">
          <span className="text-[10px] font-bold font-mono uppercase text-slate-400 tracking-wider flex items-center gap-1 justify-start">
            <Ruler className="w-3.5 h-3.5 text-slate-400" />
            2. Ajustar Medidas (mm)
          </span>

          <div className="flex flex-col gap-3">
            {/* Width Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs font-semibold">
                <label htmlFor="widthSlider" className="text-slate-600">Largura Total (A)</label>
                <span className="font-mono text-blue-600 font-bold">{dimensions.width} mm</span>
              </div>
              <input
                id="widthSlider"
                type="range"
                min={FURNITURE_TEMPLATES[selectedType].minDimensions.width}
                max={FURNITURE_TEMPLATES[selectedType].maxDimensions.width}
                step="50"
                value={dimensions.width}
                onChange={(e) => handleDimChange('width', parseInt(e.target.value))}
                className="w-full accent-blue-600 cursor-ew-resize bg-slate-100 h-2 rounded"
              />
            </div>

            {/* Height Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs font-semibold">
                <label htmlFor="heightSlider" className="text-slate-600">Altura Principal (B)</label>
                <span className="font-mono text-blue-600 font-bold">{dimensions.height} mm</span>
              </div>
              <input
                id="heightSlider"
                type="range"
                min={FURNITURE_TEMPLATES[selectedType].minDimensions.height}
                max={FURNITURE_TEMPLATES[selectedType].maxDimensions.height}
                step="10"
                value={dimensions.height}
                onChange={(e) => handleDimChange('height', parseInt(e.target.value))}
                className="w-full accent-blue-600 cursor-ew-resize bg-slate-100 h-2 rounded"
              />
            </div>

            {/* Depth Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs font-semibold">
                <label htmlFor="depthSlider" className="text-slate-600">Profundidade (C)</label>
                <span className="font-mono text-blue-600 font-bold">{dimensions.depth} mm</span>
              </div>
              <input
                id="depthSlider"
                type="range"
                min={FURNITURE_TEMPLATES[selectedType].minDimensions.depth}
                max={FURNITURE_TEMPLATES[selectedType].maxDimensions.depth}
                step="20"
                value={dimensions.depth}
                onChange={(e) => handleDimChange('depth', parseInt(e.target.value))}
                className="w-full accent-blue-600 cursor-ew-resize bg-slate-100 h-2 rounded"
              />
            </div>

            {/* If selected template is L-desk, present secondary L parameters */}
            {selectedType === 'desk_l' && (
              <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wide">Extensão Retorno (L)</span>
                
                {/* Aux Width */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <label htmlFor="auxWidthSlider" className="text-slate-600">Comprimento L</label>
                    <span className="font-mono text-amber-600 font-bold">{dimensions.auxWidth || 900} mm</span>
                  </div>
                  <input
                    id="auxWidthSlider"
                    type="range"
                    min="700"
                    max="1200"
                    step="50"
                    value={dimensions.auxWidth || 900}
                    onChange={(e) => handleDimChange('auxWidth', parseInt(e.target.value))}
                    className="w-full accent-amber-500 cursor-ew-resize bg-slate-100 h-2 rounded"
                  />
                </div>

                {/* Aux Depth */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <label htmlFor="auxDepthSlider" className="text-slate-600">Profundidade L</label>
                    <span className="font-mono text-amber-600 font-bold">{dimensions.auxDepth || 500} mm</span>
                  </div>
                  <input
                    id="auxDepthSlider"
                    type="range"
                    min="400"
                    max="650"
                    step="25"
                    value={dimensions.auxDepth || 500}
                    onChange={(e) => handleDimChange('auxDepth', parseInt(e.target.value))}
                    className="w-full accent-amber-500 cursor-ew-resize bg-slate-100 h-2 rounded"
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* D. Finish Color Chooser Card */}
        <section className="bg-white rounded-2xl border border-slate-1.5/70 p-4 shadow-xs flex flex-col gap-3">
          <span className="text-[10px] font-bold font-mono uppercase text-slate-400 tracking-wider flex items-center gap-1 justify-start">
            <Award className="w-3.5 h-3.5 text-slate-400" />
            3. Acabamento do MDF
          </span>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {MATERIALS.map((mat) => {
              const isChosen = selectedMaterialId === mat.id;
              return (
                <button
                  key={mat.id}
                  onClick={() => setSelectedMaterialId(mat.id)}
                  title={mat.namePt}
                  className={`flex flex-col items-center p-1.5 rounded-xl border flex-shrink-0 gap-1.5 transition ${
                    isChosen 
                      ? 'border-slate-800 bg-slate-50 font-bold text-slate-900' 
                      : 'border-slate-100 hover:border-slate-200 text-slate-500'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg border border-slate-200 shadow-inner ${mat.textureTint}`} />
                  <span className="text-[9px] font-semibold truncate max-w-[80px]">
                    {mat.namePt.replace('MDF ', '')}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* E. Materials Cutting List Module */}
        <section className="flex-1">
          <MaterialListGenerator
            parts={generatedParts}
            hardware={generatedHardware}
            selectedMaterial={selectedMaterial}
            onSelectPart={setSelectedPartId}
            selectedPartId={selectedPartId}
          />
        </section>

      </main>

      {/* 3. Extremely Minimal Footer */}
      <footer className="bg-white border-t border-slate-100 py-4 px-4 text-center mt-6 flex flex-col gap-2 items-center justify-center">
        <p className="text-[10px] text-slate-500 font-mono">
          ProPlane Studio Mobile • Plano de Corte Otimizado
        </p>
        <button
          onClick={handleLogout}
          className="px-3 py-1.5 text-[9px] font-bold font-mono tracking-wider uppercase text-red-500 bg-red-50 hover:bg-red-100 hover:text-red-700 rounded-lg flex items-center gap-1 transition focus:outline-none focus:ring-1 focus:ring-red-400 active:scale-95 cursor-pointer mt-1"
          title="Desconectar e reiniciar simulação de cadastro"
        >
          <LogOut className="w-3 h-3" />
          Reiniciar Simulação (Sair)
        </button>
      </footer>
    </div>
  );
}
