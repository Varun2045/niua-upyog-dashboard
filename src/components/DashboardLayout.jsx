import { useState, useEffect, useMemo, Children, isValidElement, cloneElement } from 'react';
import { getDashboardKPIs, CITIES } from '../utils/dataProcessor.js';
import { Building2, CheckCircle2, XCircle, Wallet, SlidersHorizontal, MapPin, Sun, Moon } from 'lucide-react';

export default function DashboardLayout({ 
  children, 
  selectedTenant = 'All', 
  setSelectedTenant, 
  properties = [], 
  setProperties
}) {
  const [isLightTheme, setIsLightTheme] = useState(true);

  // Synchronize theme state with document.body class list
  useEffect(() => {
    if (isLightTheme) {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
  }, [isLightTheme]);

  const toggleTheme = () => {
    setIsLightTheme(prev => !prev);
  };

  const [toast, setToast] = useState(null);

  // Navigational voice command event listener for City Filter
  useEffect(() => {
    const handleVoiceCommand = (e) => {
      const { type, value } = e.detail;
      if (type === 'CITY' && setSelectedTenant) {
        setSelectedTenant(value);
      } else if (type === 'RESET' && setSelectedTenant) {
        setSelectedTenant('All');
      }
    };
    window.addEventListener('upyog-voice-command', handleVoiceCommand);
    return () => window.removeEventListener('upyog-voice-command', handleVoiceCommand);
  }, [setSelectedTenant]);

  // Live calculation based on selected city filter
  const { 
    totalProperties, 
    approvedProperties, 
    rejectedProperties, 
    totalCollection 
  } = getDashboardKPIs(properties, selectedTenant);

  // Dynamic municipal expected annual targets for Revenue Velocity Gauge
  const totalAnnualTax = useMemo(() => {
    const filtered = selectedTenant === 'All'
      ? properties
      : properties.filter(p => p.tenant.toLowerCase() === selectedTenant.toLowerCase());
    return filtered.reduce((sum, p) => sum + (p.annual_tax_inr || 0), 0);
  }, [properties, selectedTenant]);

  const progressPercent = totalAnnualTax > 0 ? (totalCollection / totalAnnualTax) * 100 : 0;
  const progress = Math.min(Math.max(progressPercent, 0), 100);

  const velocity = useMemo(() => {
    if (progress < 50) {
      return {
        label: 'Behind Target',
        color: '#f43f5e', // Vibrant rose-500
        glow: 'rgba(244, 63, 94, 0.4)',
        textColor: 'text-rose-400',
        cardGlow: 'glow-card-rose',
        gradientStart: '#fda4af', // rose-300
        gradientEnd: '#f43f5e',
        status: 'Critical'
      };
    } else if (progress < 80) {
      return {
        label: 'On Schedule',
        color: '#f59e0b', // Vibrant amber-500
        glow: 'rgba(245, 158, 11, 0.4)',
        textColor: 'text-amber-400',
        cardGlow: 'glow-card-amber',
        gradientStart: '#fde047', // yellow-300
        gradientEnd: '#d97706', // amber-600
        status: 'Moderate'
      };
    } else {
      return {
        label: 'Ahead of Target',
        color: '#10b981', // Vibrant emerald-500
        glow: 'rgba(16, 185, 129, 0.4)',
        textColor: 'text-emerald-400',
        cardGlow: 'glow-card-emerald',
        gradientStart: '#6ee7b7', // emerald-300
        gradientEnd: '#059669', // emerald-600
        status: 'Optimal'
      };
    }
  }, [progress]);

  // SVG Gauge specifications and circular trigonometric indicator dot mapping
  const radius = 38;
  const strokeWidth = 6.5;
  const circumference = 2 * Math.PI * radius; // ~238.76
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  // Start at -90 degrees (12 o'clock top position)
  const angle = -Math.PI / 2 + (progress / 100) * 2 * Math.PI;
  const dotX = 60 + radius * Math.cos(angle);
  const dotY = 60 + radius * Math.sin(angle);





  // Toast Auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Currency Formatter Helper
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Clone children to inject dynamic states automatically if they can receive it
  const childrenWithProps = Children.map(children, child => {
    if (isValidElement(child)) {
      return cloneElement(child, { 
        selectedTenant,
        setSelectedTenant,
        properties,
        setProperties
      });
    }
    return child;
  });

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-10">
      
      {/* Top Navigation / Filter Bar */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 pb-8 border-b border-white/10 relative">
        <div className="space-y-2">
          {/* UPYOG Brand Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
            Enterprise Analytics Portal
          </div>
          
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400">
            UPYOG Platform Analytics
          </h1>
          <p className="text-slate-400 text-sm font-medium">
            Property Tax Performance &bull; Multi-Tenant Assessment &bull; Live Platform Audits
          </p>
        </div>

        {/* Double-Row Header Control Desk */}
        <div className="flex flex-col gap-3 self-start lg:self-center items-end w-full lg:w-auto">
          {/* Row 1: Filters & Theme toggles */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white/[0.02] border border-white/10 rounded-2xl p-3 backdrop-blur-md w-full sm:w-auto">
            <div className="flex items-center gap-2 text-slate-400 px-2">
              <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
              <label htmlFor="tenant-select" className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Filter City:
              </label>
            </div>
            
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <select
                  id="tenant-select"
                  value={selectedTenant}
                  onChange={(e) => setSelectedTenant(e.target.value)}
                  className="w-full sm:w-[290px] bg-slate-900/90 border border-white/10 text-white rounded-xl pl-10 pr-12 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition cursor-pointer font-medium text-sm appearance-none"
                >
                  <option value="All">All Cities (Consolidated)</option>
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-xs">
                  ▼
                </div>
              </div>

              {/* Dark & Light Theme Toggle Button */}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2.5 bg-slate-900/90 border border-white/10 hover:border-indigo-500/30 text-slate-300 hover:text-white rounded-xl transition cursor-pointer flex items-center justify-center shadow-md hover:scale-105"
                title={isLightTheme ? "Switch to Cyber Dark Mode" : "Switch to Clean Light Mode"}
              >
                {isLightTheme ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
              </button>
            </div>
          </div>

        </div>
      </header>


      {/* KPI Cards Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        
        {/* Card 0: Neon Speedometer Target Revenue Velocity Gauge */}
        <div className={`glass-card ${velocity.cardGlow} rounded-2xl p-5 flex items-center justify-between shadow-xl relative overflow-hidden group transition-all duration-500`}>
          <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-2xl group-hover:scale-110 transition-all duration-500" style={{ background: `${velocity.color}08` }}></div>
          
          <div className="space-y-2 relative z-10 flex-grow">
            <p className={`text-[11px] font-bold uppercase tracking-widest ${velocity.textColor}`}>Target Velocity</p>
            <div className="space-y-0.5">
              <h3 className="text-xl font-extrabold text-white tracking-tight leading-none flex items-baseline gap-1">
                {progress.toFixed(1)}%
              </h3>
              <p className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: velocity.color }}></span>
                {velocity.label}
              </p>
            </div>
            <p className="text-[9px] text-slate-500 leading-normal">Of annual target collected</p>
          </div>

          {/* SVG Speedometer Gauge Ring */}
          <div className="relative shrink-0 w-[100px] h-[100px] flex items-center justify-center z-10">
            <svg width="100" height="100" viewBox="0 0 120 120" className="drop-shadow-[0_0_8px_rgba(0,0,0,0.5)]">
              <defs>
                <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={velocity.gradientStart} />
                  <stop offset="100%" stopColor={velocity.gradientEnd} />
                </linearGradient>
                <filter id="glowFilter">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              {/* Background Track Circle */}
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke={isLightTheme ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.05)"}
                strokeWidth={strokeWidth}
              />

              {/* Foreground Progress Circle */}
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke="url(#gaugeGrad)"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
                style={{ transition: 'stroke-dashoffset 0.8s ease-in-out' }}
              />

              {/* Pulse Neon Indicator Dot at the progress endpoint */}
              {progress > 0 && (
                <g>
                  <circle
                    cx={dotX}
                    cy={dotY}
                    r="6.5"
                    fill={velocity.color}
                    opacity="0.75"
                    className="animate-ping"
                    style={{ transformOrigin: `${dotX}px ${dotY}px` }}
                  />
                  <circle
                    cx={dotX}
                    cy={dotY}
                    r="4.5"
                    fill={velocity.color}
                    filter="url(#glowFilter)"
                  />
                  <circle
                    cx={dotX}
                    cy={dotY}
                    r="2"
                    fill="#ffffff"
                  />
                </g>
              )}
            </svg>
            
            {/* Center status label inside the circle for extra premium look */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none">
              <span className={`text-[10px] font-extrabold tracking-tight ${velocity.textColor}`}>
                {velocity.status}
              </span>
            </div>
          </div>
        </div>
        
        {/* Card 1: Total Registered */}
        <div className="glass-card glow-card-indigo rounded-2xl p-6 flex items-center justify-between shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-all duration-500"></div>
          <div className="space-y-2 relative z-10">
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Total Registered</p>
            <h3 className="text-3xl font-extrabold text-white tracking-tight">{totalProperties.toLocaleString()}</h3>
            <p className="text-[10px] text-indigo-400 font-semibold">Active municipal registry</p>
          </div>
          <div className="p-3.5 bg-indigo-500/10 rounded-2xl text-indigo-400 border border-indigo-500/20 group-hover:scale-110 transition-transform duration-300 relative z-10">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2: Approved */}
        <div className="glass-card glow-card-emerald rounded-2xl p-6 flex items-center justify-between shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-all duration-500"></div>
          <div className="space-y-2 relative z-10">
            <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">Approved</p>
            <h3 className="text-3xl font-extrabold text-emerald-400 tracking-tight">{approvedProperties.toLocaleString()}</h3>
            <p className="text-[10px] text-emerald-400 font-semibold">Approved tax compliance</p>
          </div>
          <div className="p-3.5 bg-emerald-500/10 rounded-2xl text-emerald-400 border border-emerald-500/20 group-hover:scale-110 transition-transform duration-300 relative z-10">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Card 3: Rejected */}
        <div className="glass-card glow-card-rose rounded-2xl p-6 flex items-center justify-between shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 rounded-full blur-2xl group-hover:bg-rose-500/10 transition-all duration-500"></div>
          <div className="space-y-2 relative z-10">
            <p className="text-[11px] font-bold uppercase tracking-widest text-rose-400">Rejected</p>
            <h3 className="text-3xl font-extrabold text-rose-400 tracking-tight">{rejectedProperties.toLocaleString()}</h3>
            <p className="text-[10px] text-slate-400 font-semibold">Applications rejected</p>
          </div>
          <div className="p-3.5 bg-rose-500/10 rounded-2xl text-rose-400 border border-rose-500/20 group-hover:scale-110 transition-transform duration-300 relative z-10">
            <XCircle className="w-6 h-6" />
          </div>
        </div>

        {/* Card 4: Total Collection */}
        <div className="glass-card glow-card-amber rounded-2xl p-6 flex items-center justify-between shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-all duration-500"></div>
          <div className="space-y-2 relative z-10">
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">Total Collection</p>
            <h3 className="text-2xl font-extrabold text-amber-400 tracking-tight leading-tight">
              {formatCurrency(totalCollection)}
            </h3>
            <p className="text-[10px] text-slate-500">Revenue collected from approved tax</p>
          </div>
          <div className="p-3.5 bg-amber-500/10 rounded-2xl text-amber-400 border border-amber-500/20 group-hover:scale-110 transition-transform duration-300 relative z-10">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

      </section>

      {/* Render children slots cleanly for charts & bots */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {childrenWithProps}
      </main>

      {/* Dynamic Toast Notification (Subtle premium glassmorphic banner) */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm bg-slate-900/95 border border-indigo-500/30 rounded-2xl p-4 shadow-2xl shadow-indigo-500/10 backdrop-blur-xl animate-in slide-in-from-bottom duration-300 flex items-start gap-3">
          <div className="p-2 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400 shrink-0">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping block"></span>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-white leading-none">{toast.message}</p>
            <p className="text-[10px] text-slate-400 font-medium leading-tight">{toast.detail}</p>
          </div>
        </div>
      )}
    </div>
  );
}