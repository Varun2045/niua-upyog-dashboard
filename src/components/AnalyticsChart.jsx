import { useState } from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  CartesianGrid
} from 'recharts';
import { getCityComparisonData } from '../utils/dataProcessor.js';
import { TrendingUp, X, MapPin } from 'lucide-react';

// Sleek customized glass tooltip for premium look
const CustomTooltip = ({ active, payload, label, selectedTenant }) => {
  if (active && payload && payload.length) {
    const isSelected = selectedTenant && selectedTenant !== 'All' && label.toLowerCase() === selectedTenant.toLowerCase();

    return (
      <div className={`p-4 rounded-xl border backdrop-blur-xl shadow-2xl space-y-2.5 transition-all duration-300 ${
        isSelected 
          ? 'bg-indigo-950/85 border-indigo-500/40 shadow-indigo-500/10' 
          : 'bg-slate-900/90 border-white/10'
      }`}>
        <div className="flex items-center justify-between gap-4">
          <p className="font-bold text-white text-sm tracking-tight">{label}</p>
          {isSelected && (
            <span className="text-[9px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded">
              Active Filter
            </span>
          )}
        </div>
        <div className="space-y-1.5 text-xs text-slate-300">
          {payload.map((pld, index) => (
            <div key={index} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: pld.color || pld.fill }}></span>
                {pld.name}:
              </span>
              <span className="font-bold text-white">
                {pld.name.includes('Collection') || pld.name.includes('Forecast')
                  ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(pld.value) 
                  : pld.value.toLocaleString()
                }
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function AnalyticsChart({ selectedTenant = 'All', setSelectedTenant, properties = [] }) {
  const [isForecasting, setIsForecasting] = useState(false);
  const [chartView, setChartView] = useState('collection'); // 'collection' or 'status'

  // Compute standard bar chart data
  const rawData = getCityComparisonData(properties && properties.length > 0 ? properties : undefined);
  const chartData = rawData.map(city => {
    const forecastedCollection = city['Collection (₹)'] > 0 
      ? Math.round(city['Collection (₹)'] * 1.15) 
      : Math.round((city.Approved * 12500) * 1.15);

    return {
      ...city,
      'Forecast (₹)': isForecasting ? forecastedCollection : 0,
      opacity: selectedTenant === 'All' || city.name.toLowerCase() === selectedTenant.toLowerCase() ? 1 : 0.35
    };
  });

  const handleCellClick = (entry) => {
    if (setSelectedTenant) {
      if (selectedTenant.toLowerCase() === entry.name.toLowerCase()) {
        setSelectedTenant('All');
      } else {
        setSelectedTenant(entry.name);
      }
    }
  };

  return (
    <div className="lg:col-span-7 glass-card rounded-2xl p-6 shadow-2xl space-y-6 relative overflow-hidden group">
      {/* Background ambient light */}
      <div className="absolute top-0 left-0 w-48 h-48 bg-indigo-500/2 rounded-full blur-3xl pointer-events-none"></div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/5">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            City Breakdown Comparison
          </h2>
          <p className="text-slate-400 text-xs">
            Comparative operational summary across all 10 active tenant registries.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 justify-start sm:justify-end w-full sm:w-auto">
          {/* Chart View Toggle Switch */}
          <div className="flex items-center gap-1 bg-white/[0.03] border border-white/10 rounded-xl p-1 shrink-0">
            <button
              type="button"
              onClick={() => setChartView('collection')}
              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition cursor-pointer select-none ${
                chartView === 'collection'
                  ? 'bg-indigo-500/20 text-indigo-300 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="View revenue collection comparison"
            >
              Collections
            </button>
            <button
              type="button"
              onClick={() => setChartView('status')}
              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition cursor-pointer select-none ${
                chartView === 'status'
                  ? 'bg-indigo-500/20 text-indigo-300 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="View property approval status counts"
            >
              Status Counts
            </button>
          </div>

          {/* Predictive AI Forecasting Switch (only relevant in collection view) */}
          {chartView === 'collection' && (
            <button
              type="button"
              onClick={() => setIsForecasting(prev => !prev)}
              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 border rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-sm hover:scale-105 select-none ${
                isForecasting
                  ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300 shadow-md shadow-indigo-500/5'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
              }`}
              title="Toggle AI-powered 6-Month Revenue Projection"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              AI Forecast
            </button>
          )}

          {selectedTenant !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedTenant('All')}
              className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/15 border border-indigo-500/20 hover:border-indigo-500/40 px-2.5 py-1.5 rounded-xl select-none flex items-center gap-1.5 transition duration-300 cursor-pointer group/badge"
              title="Click to clear city filter"
            >
              <MapPin className="w-3 h-3 text-indigo-400" />
              <span>{selectedTenant}</span>
              <X className="w-3 h-3 text-indigo-400/60 group-hover/badge:text-indigo-400 transition-colors" />
            </button>
          )}
        </div>
      </div>

      <div className="h-[380px] w-full text-[11px] font-medium font-sans">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: -5, bottom: 20 }}>
            {/* Direct linear gradient definitions for glossy chart presentation */}
            <defs>
              <linearGradient id="collectionGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#4338ca" />
              </linearGradient>
              <linearGradient id="approvedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="rejectedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fb7185" />
                <stop offset="100%" stopColor="#e11d48" />
              </linearGradient>
              <linearGradient id="pendingGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#4f46e5" />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
            
            <XAxis 
              dataKey="name" 
              stroke="#64748b" 
              tickLine={false} 
              axisLine={false}
              dy={10}
              angle={-25}
              textAnchor="end"
            />
            
            <YAxis 
              stroke="#64748b" 
              tickLine={false} 
              axisLine={false}
              dx={-5}
              tickFormatter={(val) => 
                chartView === 'collection' 
                  ? `₹${(val / 100000).toFixed(1)}L` 
                  : val.toLocaleString()
              }
            />

            {isForecasting && chartView === 'collection' && (
              <YAxis 
                yAxisId="right" 
                orientation="right" 
                stroke="#818cf8" 
                tickLine={false} 
                axisLine={false}
                dx={5}
                tickFormatter={(val) => `₹${(val / 100000).toFixed(1)}L`}
              />
            )}
            
            <Tooltip content={<CustomTooltip selectedTenant={selectedTenant} />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
            
            <Legend 
              verticalAlign="top" 
              height={36} 
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ paddingBottom: 20, fontSize: '11px', fontWeight: 600, color: '#94a3b8' }}
            />

            {/* Render bars dynamically based on the selected chartView */}
            {chartView === 'collection' ? (
              <>
                <Bar dataKey="Collection (₹)" name="Total Tax Collected" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-collection-${index}`} 
                      fill="url(#collectionGrad)" 
                      fillOpacity={entry.opacity} 
                      onClick={() => handleCellClick(entry)}
                      className="cursor-pointer transition-all duration-300 hover:brightness-110"
                    />
                  ))}
                </Bar>
                {isForecasting && (
                  <Bar yAxisId="right" dataKey="Forecast (₹)" name="6-Month Revenue Forecast" radius={[4, 4, 0, 0]} strokeDasharray="4 4">
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-forecast-${index}`} 
                        fill="url(#forecastGrad)" 
                        fillOpacity={entry.opacity} 
                        onClick={() => handleCellClick(entry)}
                        className="cursor-pointer transition-all duration-300 hover:brightness-110"
                      />
                    ))}
                  </Bar>
                )}
              </>
            ) : (
              <>
                <Bar dataKey="Approved" name="Approved Properties" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-approved-${index}`} 
                      fill="url(#approvedGrad)" 
                      fillOpacity={entry.opacity} 
                      onClick={() => handleCellClick(entry)}
                      className="cursor-pointer transition-all duration-300 hover:brightness-110"
                    />
                  ))}
                </Bar>
                <Bar dataKey="Pending" name="Pending Review" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-pending-${index}`} 
                      fill="url(#pendingGrad)" 
                      fillOpacity={entry.opacity} 
                      onClick={() => handleCellClick(entry)}
                      className="cursor-pointer transition-all duration-300 hover:brightness-110"
                    />
                  ))}
                </Bar>
                <Bar dataKey="Rejected" name="Rejected Compliance" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-rejected-${index}`} 
                      fill="url(#rejectedGrad)" 
                      fillOpacity={entry.opacity} 
                      onClick={() => handleCellClick(entry)}
                      className="cursor-pointer transition-all duration-300 hover:brightness-110"
                    />
                  ))}
                </Bar>
              </>
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}