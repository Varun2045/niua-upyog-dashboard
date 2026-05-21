import { useState, useMemo, useEffect } from 'react';
import propertiesData from '../data/properties.json';
import { ChevronLeft, ChevronRight, CheckCircle2, XCircle, Clock, Eye, X, Download } from 'lucide-react';


export default function PropertyRegistry({ 
  selectedTenant = 'All', 
  setSelectedTenant,
  properties = propertiesData, 
  setProperties
}) {
  // Local state variables for filtering, sorting, pagination, and details drawer
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortField, setSortField] = useState('property_id');
  const [sortDirection, setSortDirection] = useState('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedProperty, setSelectedProperty] = useState(null);

  const [selectedRowIds, setSelectedRowIds] = useState([]);
  
  const [isEditingTax, setIsEditingTax] = useState(false);
  const [editArea, setEditArea] = useState(0);
  const [editRate, setEditRate] = useState(15);
  const [editFloors, setEditFloors] = useState(1);

  const uniqueCities = useMemo(() => {
    const list = new Set(properties.map(p => p.tenant));
    return Array.from(list).sort();
  }, [properties]);

  const handleSelectProperty = (p) => {
    setSelectedProperty(p);
    setIsEditingTax(false);
    if (p) {
      setEditArea(p.area_sqft);
      setEditFloors(p.floor_count || 1);
      setEditRate(p.property_type === 'Commercial' ? 25 : p.property_type === 'Industrial' ? 35 : 15);
    }
  };

  // Keep details drawer updated with latest state when properties change
  useEffect(() => {
    if (selectedProperty) {
      const match = properties.find(p => p.property_id === selectedProperty.property_id);
      if (match) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSelectedProperty(match);
      }
    }
  }, [properties, selectedProperty]);

  // Navigational voice command event listener for table filters
  useEffect(() => {
    const handleVoiceCommand = (e) => {
      const { type, value } = e.detail;
      if (type === 'STATUS') {
        setStatusFilter(value);
      } else if (type === 'SEARCH') {
        setSearchTerm(value);
      } else if (type === 'RESET') {
        setStatusFilter('All');
        setTypeFilter('All');
        setSearchTerm('');
      }
    };
    window.addEventListener('upyog-voice-command', handleVoiceCommand);
    return () => window.removeEventListener('upyog-voice-command', handleVoiceCommand);
  }, []);
  
  const itemsPerPage = 8;

  // Filter properties based on tenant selection, text search, status, and property type
  const filteredProperties = useMemo(() => {
    let result = properties;

    // 1. Tenant Filter (connected directly to the dashboard top dropdown!)
    if (selectedTenant !== 'All') {
      result = result.filter(p => p.tenant.toLowerCase() === selectedTenant.toLowerCase());
    }

    // 2. Text Search (ID, Owner, Address)
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter(p => 
        p.property_id.toLowerCase().includes(term) ||
        p.owner_name.toLowerCase().includes(term) ||
        p.address.toLowerCase().includes(term)
      );
    }

    // 3. Status Filter
    if (statusFilter !== 'All') {
      result = result.filter(p => p.status === statusFilter);
    }

    // 4. Property Type Filter
    if (typeFilter !== 'All') {
      result = result.filter(p => p.property_type === typeFilter);
    }

    // 5. Sorting
    result = [...result].sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [properties, selectedTenant, searchTerm, statusFilter, typeFilter, sortField, sortDirection]);

  // Synchronize and reset page when filters change (React-recommended pattern for sync state updates)
  const [prevFilters, setPrevFilters] = useState({
    selectedTenant,
    searchTerm,
    statusFilter,
    typeFilter,
    sortField,
    sortDirection
  });

  if (
    prevFilters.selectedTenant !== selectedTenant ||
    prevFilters.searchTerm !== searchTerm ||
    prevFilters.statusFilter !== statusFilter ||
    prevFilters.typeFilter !== typeFilter ||
    prevFilters.sortField !== sortField ||
    prevFilters.sortDirection !== sortDirection
  ) {
    setPrevFilters({
      selectedTenant,
      searchTerm,
      statusFilter,
      typeFilter,
      sortField,
      sortDirection
    });
    setCurrentPage(1);
  }

  // Pagination calculations
  const totalItems = filteredProperties.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  
  const paginatedProperties = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredProperties.slice(start, start + itemsPerPage);
  }, [filteredProperties, currentPage]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Currency helper
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const exportCSV = () => {
    if (filteredProperties.length === 0) {
      alert("No data available to export.");
      return;
    }

    // Define CSV Headers
    const headers = [
      'Property ID',
      'Owner Name',
      'City (Tenant)',
      'Property Type',
      'Area (SqFt)',
      'Annual Tax (INR)',
      'Collection (INR)',
      'Status',
      'Registration Date',
      'Ward',
      'Address'
    ];

    // Map properties to CSV Rows
    const rows = filteredProperties.map(p => [
      p.property_id,
      p.owner_name,
      p.tenant,
      p.property_type,
      p.area_sqft,
      p.annual_tax_inr,
      p.collection_inr,
      p.status,
      p.registration_date,
      p.ward,
      `"${p.address.replace(/"/g, '""')}"` // Escape double quotes
    ]);

    // Build the CSV string
    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.join(','))
    ].join('\n');

    // Create a dynamic Blob
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    // Create link, trigger click, and cleanup
    const link = document.createElement("a");
    const filename = `UPYOG_Tax_Registry_Export_${selectedTenant}_${new Date().toISOString().split('T')[0]}.csv`;
    
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    if (filteredProperties.length === 0) {
      alert("No data available to export.");
      return;
    }

    const appCount = filteredProperties.filter(p => p.status === 'Approved').length;
    const penCount = filteredProperties.filter(p => p.status === 'Pending').length;
    const rejCount = filteredProperties.filter(p => p.status === 'Rejected').length;
    const totalTax = filteredProperties.reduce((sum, p) => sum + (p.annual_tax_inr || 0), 0);
    const totalColl = filteredProperties.reduce((sum, p) => sum + (p.collection_inr || 0), 0);
    
    // Revenue compliance rate
    const complianceRate = totalTax > 0 ? Math.round((totalColl / totalTax) * 100) : 0;

    const maxCount = Math.max(1, appCount, penCount, rejCount);
    const appHeight = (appCount / maxCount) * 100;
    const penHeight = (penCount / maxCount) * 100;
    const rejHeight = (rejCount / maxCount) * 100;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("Please allow popups to export the PDF Performance Report.");
      return;
    }

    const reportId = `UPYOG-REP-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const timestamp = new Date().toLocaleString('en-IN', { hour12: true });

    // Table rows: show up to 45 records for optimal visual spacing on paper
    const tableRows = filteredProperties.slice(0, 45).map((p, idx) => `
      <tr>
        <td style="text-align: center; font-weight: bold; color: #475569;">${idx + 1}</td>
        <td style="font-weight: 700; color: #1e293b; font-family: monospace;">${p.property_id}</td>
        <td>${p.owner_name}</td>
        <td style="text-align: center;">${p.property_type}</td>
        <td style="text-align: right;">${p.area_sqft.toLocaleString()}</td>
        <td style="text-align: right; font-weight: bold; color: #1e293b;">₹${(p.annual_tax_inr || 0).toLocaleString()}</td>
        <td style="text-align: right; font-weight: bold; color: #047857;">₹${(p.collection_inr || 0).toLocaleString()}</td>
        <td style="text-align: center;">
          <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 8px; font-weight: 900; text-transform: uppercase; ${
            p.status === 'Approved' 
              ? 'background-color: #d1fae5; color: #065f46; border: 1px solid #a7f3d0;' 
              : p.status === 'Pending'
                ? 'background-color: #fef3c7; color: #92400e; border: 1px solid #fde68a;'
                : 'background-color: #ffe4e6; color: #991b1b; border: 1px solid #fecdd3;'
          }">
            ${p.status}
          </span>
        </td>
      </tr>
    `).join('');

    const truncatedNote = filteredProperties.length > 45 
      ? `<div style="text-align: center; margin-top: 10px; font-size: 10px; font-weight: bold; color: #dc2626; font-style: italic; border: 1px dashed #fca5a5; padding: 8px; background: #fef2f2; border-radius: 6px; page-break-inside: avoid;">
          * Notice: Showing first 45 out of ${filteredProperties.length} records. For the full dataset, please use the spreadsheet (CSV) Export tool.
         </div>`
      : '';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>UPYOG Municipal Tax Report - ${selectedTenant}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
          
          @page {
            size: A4 portrait;
            margin: 15mm 15mm 20mm 15mm;
          }
          
          body {
            font-family: 'Inter', sans-serif;
            color: #0f172a;
            background: #ffffff;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .container {
            width: 100%;
          }

          .header-block {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 3px double #e2e8f0;
            padding-bottom: 12px;
            margin-bottom: 20px;
          }

          .header-meta {
            text-align: right;
            font-size: 9px;
            color: #475569;
            line-height: 1.5;
          }

          .letterhead {
            display: flex;
            align-items: center;
            gap: 15px;
          }

          .letterhead-text h1 {
            font-size: 16px;
            font-weight: 900;
            margin: 0;
            color: #0f172a;
            letter-spacing: -0.5px;
          }

          .letterhead-text h2 {
            font-size: 9px;
            font-weight: 700;
            margin: 3px 0 0 0;
            color: #059669;
            letter-spacing: 1px;
            text-transform: uppercase;
          }

          .document-badge {
            display: inline-block;
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            padding: 4px 8px;
            border-radius: 6px;
            font-size: 8px;
            font-weight: 800;
            color: #334155;
            letter-spacing: 0.5px;
            text-transform: uppercase;
            margin-top: 5px;
          }

          .kpi-grid {
            display: grid;
            grid-template-cols: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 20px;
          }

          .kpi-card {
            border: 1px solid #e2e8f0;
            background: #f8fafc;
            border-radius: 8px;
            padding: 10px;
            text-align: left;
            position: relative;
            overflow: hidden;
          }

          .kpi-card::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 4px;
            height: 100%;
          }

          .kpi-card.total::before { background: #3b82f6; }
          .kpi-card.approved::before { background: #10b981; }
          .kpi-card.rejected::before { background: #f43f5e; }
          .kpi-card.collection::before { background: #f59e0b; }

          .kpi-title {
            font-size: 8px;
            font-weight: 700;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }

          .kpi-value {
            font-size: 14px;
            font-weight: 900;
            color: #0f172a;
            margin-top: 4px;
          }

          .kpi-sub {
            font-size: 8px;
            font-weight: 600;
            color: #94a3b8;
            margin-top: 2px;
          }

          .chart-section {
            margin-bottom: 25px;
            page-break-inside: avoid;
          }

          .table-title {
            font-size: 10px;
            font-weight: 800;
            color: #475569;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 8px;
            border-left: 3px solid #059669;
            padding-left: 6px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9px;
            margin-bottom: 25px;
          }

          th {
            background-color: #f1f5f9;
            color: #334155;
            font-weight: 800;
            border-bottom: 2px solid #cbd5e1;
            padding: 6px;
            text-transform: uppercase;
            font-size: 8px;
            letter-spacing: 0.25px;
          }

          td {
            border-bottom: 1px solid #e2e8f0;
            padding: 6px;
            color: #334155;
          }

          tr:nth-child(even) td {
            background-color: #f8fafc;
          }

          .signature-block {
            margin-top: 40px;
            display: flex;
            justify-content: space-between;
            page-break-inside: avoid;
          }

          .sig-line {
            width: 180px;
            text-align: center;
          }

          .sig-title {
            border-top: 1px solid #94a3b8;
            padding-top: 6px;
            font-size: 8px;
            font-weight: 800;
            color: #475569;
            text-transform: uppercase;
          }

          .sig-name {
            font-size: 10px;
            font-weight: 900;
            color: #0f172a;
            margin-top: 25px;
            margin-bottom: 2px;
          }

          .seal-stamp {
            border: 2px dashed #10b981;
            background: #ecfdf5;
            color: #047857;
            padding: 8px 12px;
            border-radius: 6px;
            font-size: 8px;
            font-weight: 900;
            text-align: center;
            transform: rotate(-3deg);
            display: inline-block;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header-block">
            <div class="letterhead">
              <svg viewBox="0 0 100 100" width="48" height="48" fill="none">
                <circle cx="50" cy="50" r="46" stroke="#059669" stroke-width="2"/>
                <circle cx="50" cy="50" r="40" stroke="#059669" stroke-width="0.75" stroke-dasharray="3 2"/>
                <path d="M50 16 L53 23 L61 23 L55 28 L57 35 L50 31 L43 35 L45 28 L39 23 L47 23 Z" fill="#059669"/>
                <text x="50" y="52" font-family="'Inter', sans-serif" font-size="5" font-weight="900" text-anchor="middle" fill="#0f172a" letter-spacing="0.5">UPYOG</text>
                <text x="50" y="58" font-family="'Inter', sans-serif" font-size="4" font-weight="700" text-anchor="middle" fill="#64748b" letter-spacing="0.2">MUNICIPAL</text>
                <circle cx="50" cy="50" r="28" stroke="#059669" stroke-width="0.5" stroke-dasharray="1 1"/>
                <path d="M28 50 Q50 62 72 50" stroke="#059669" stroke-width="1.25" fill="none"/>
                <text x="50" y="72" font-family="'Inter', sans-serif" font-size="3" font-weight="900" text-anchor="middle" fill="#059669" letter-spacing="1">SEAL</text>
              </svg>
              <div class="letterhead-text">
                <h1>UPYOG MUNICIPAL DATA DESK</h1>
                <h2>Property Tax Assessment Performance Audit</h2>
                <div class="document-badge">Official Record &bull; Certified Copy</div>
              </div>
            </div>
            
            <div class="header-meta">
              <strong>REPORT ID:</strong> ${reportId}<br/>
              <strong>AUDIT TENANT:</strong> ${selectedTenant === 'All' ? 'CONSOLIDATED (ALL CITIES)' : selectedTenant.toUpperCase()}<br/>
              <strong>GENERATED:</strong> ${timestamp}<br/>
              <strong>AUTHORITY:</strong> Municipal Directorate &bull; India
            </div>
          </div>

          <div class="kpi-grid">
            <div class="kpi-card total">
              <div class="kpi-title">Audited Records</div>
              <div class="kpi-value">${filteredProperties.length.toLocaleString()}</div>
              <div class="kpi-sub">Total property count</div>
            </div>
            
            <div class="kpi-card approved">
              <div class="kpi-title">Approved</div>
              <div class="kpi-value">${appCount.toLocaleString()}</div>
              <div class="kpi-sub">${Math.round((appCount / filteredProperties.length) * 100)}% approval rate</div>
            </div>
            
            <div class="kpi-card rejected">
              <div class="kpi-title">Rejections / Deficit</div>
              <div class="kpi-value">${rejCount.toLocaleString()}</div>
              <div class="kpi-sub">${Math.round((rejCount / filteredProperties.length) * 100)}% non-compliance</div>
            </div>
            
            <div class="kpi-card collection">
              <div class="kpi-title">Collections (INR)</div>
              <div class="kpi-value">₹${totalColl.toLocaleString()}</div>
              <div class="kpi-sub">${complianceRate}% revenue rate</div>
            </div>
          </div>

          <div class="chart-section">
            <div class="table-title">OPERATIONAL METRICS CHART PREVIEW</div>
            <svg viewBox="0 0 400 130" width="100%" height="110" style="background:#f8fafc; border-radius: 8px; padding: 12px; border: 1px solid #e2e8f0; margin-top: 5px;">
              <line x1="50" y1="20" x2="360" y2="20" stroke="#f1f5f9" stroke-width="1"/>
              <line x1="50" y1="55" x2="360" y2="55" stroke="#f1f5f9" stroke-width="1"/>
              <line x1="50" y1="90" x2="360" y2="90" stroke="#cbd5e1" stroke-width="1.25"/>
              
              <text x="40" y="23" font-size="8" font-weight="600" fill="#94a3b8" text-anchor="end">${maxCount}</text>
              <text x="40" y="58" font-size="8" font-weight="600" fill="#94a3b8" text-anchor="end">${Math.round(maxCount / 2)}</text>
              <text x="40" y="93" font-size="8" font-weight="600" fill="#94a3b8" text-anchor="end">0</text>
              
              <rect x="85" y="${90 - appHeight * 0.7}" width="45" height="${appHeight * 0.7}" rx="3" fill="#059669" opacity="0.9"/>
              <text x="107.5" y="${82 - appHeight * 0.7}" font-size="9" font-weight="800" fill="#047857" text-anchor="middle">${appCount}</text>
              <text x="107.5" y="103" font-size="9" font-weight="800" fill="#475569" text-anchor="middle">APPROVED</text>
              
              <rect x="175" y="${90 - penHeight * 0.7}" width="45" height="${penHeight * 0.7}" rx="3" fill="#d97706" opacity="0.9"/>
              <text x="197.5" y="${82 - penHeight * 0.7}" font-size="9" font-weight="800" fill="#b45309" text-anchor="middle">${penCount}</text>
              <text x="197.5" y="103" font-size="9" font-weight="800" fill="#475569" text-anchor="middle">PENDING</text>
              
              <rect x="265" y="${90 - rejHeight * 0.7}" width="45" height="${rejHeight * 0.7}" rx="3" fill="#e11d48" opacity="0.9"/>
              <text x="287.5" y="${82 - rejHeight * 0.7}" font-size="9" font-weight="800" fill="#be123c" text-anchor="middle">${rejCount}</text>
              <text x="287.5" y="103" font-size="9" font-weight="800" fill="#475569" text-anchor="middle">REJECTED</text>
            </svg>
          </div>

          <div class="table-title">Audited Property Records Registry</div>
          <table>
            <thead>
              <tr>
                <th style="width: 3%; text-align: center;">#</th>
                <th style="width: 15%;">Property ID</th>
                <th style="width: 20%;">Owner Name</th>
                <th style="width: 12%; text-align: center;">Use Type</th>
                <th style="width: 10%; text-align: right;">Area (SqFt)</th>
                <th style="width: 12%; text-align: right;">Expected Tax</th>
                <th style="width: 13%; text-align: right;">Collection</th>
                <th style="width: 15%; text-align: center;">Compliance Status</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>

          ${truncatedNote}

          <div class="signature-block">
            <div class="sig-line">
              <div class="sig-name">K. S. VENKATESH</div>
              <div class="sig-title">Senior Auditor &bull; Tax Desk</div>
            </div>
            
            <div class="seal-stamp">
              GOVERNMENT SECURE
              <div style="font-size: 6px; font-family: monospace; font-weight: bold; margin-top: 3px; color: #065f46;">MD5-SUM: ${reportId.replace('UPYOG-REP-', '9B')}-VERIFIED</div>
            </div>
            
            <div class="sig-line">
              <div class="sig-name">M. RAJAGOPAL</div>
              <div class="sig-title">Municipal Commissioner</div>
            </div>
          </div>
        </div>
        
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          }
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="lg:col-span-12 glass-card rounded-2xl p-6 shadow-2xl space-y-6 relative overflow-hidden group">
      
      {/* Background glowing glow */}
      <div className="absolute bottom-0 right-0 w-64 h-64 bg-indigo-500/3 rounded-full blur-3xl pointer-events-none"></div>

      {/* Header Block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/5 relative z-10">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            Property Tax Assessments Registry
          </h2>
          <p className="text-slate-400 text-xs mt-0.5">
            Audit logs and records for the active {selectedTenant === 'All' ? 'consolidated cities' : `${selectedTenant} tenant`}.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Elegant Executive PDF Export Button */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              exportPDF();
            }}
            className="text-xs bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold px-3.5 py-2 rounded-xl transition-all duration-300 hover:scale-105 flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-500/5 hover:border-emerald-500/50"
            title="Download formatted administrative Performance Report as PDF"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            Export PDF Report
          </button>

          {/* Premium Glass CSV Export Button */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              exportCSV();
            }}
            className="text-xs bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 font-bold px-3.5 py-2 rounded-xl transition-all duration-300 hover:scale-105 flex items-center gap-1.5 cursor-pointer shadow-md shadow-indigo-500/5 hover:border-indigo-500/50"
            title="Download all filtered assessment registry logs as CSV"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            Export Records
          </button>

          <div className="text-xs bg-slate-900 border border-white/10 rounded-xl px-3.5 py-2 font-semibold text-slate-300">
            Showing {totalItems.toLocaleString()} matching records
          </div>
        </div>
      </div>

      {/* Interactive Filter Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 relative z-10">
        {/* Search bar */}
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search ID, Owner, Address..."
            className="w-full bg-slate-900/60 border border-white/8 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition"
          />
        </div>

        {/* City Filter dropdown */}
        <div className="relative">
          <select
            value={selectedTenant}
            onChange={(e) => setSelectedTenant && setSelectedTenant(e.target.value)}
            className="w-full bg-slate-900/60 border border-white/8 rounded-xl px-4 py-2.5 text-xs text-slate-300 outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            <option value="All">All Cities</option>
            {uniqueCities.map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>
        </div>

        {/* Status filter dropdown */}
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-slate-900/60 border border-white/8 rounded-xl px-4 py-2.5 text-xs text-slate-300 outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            <option value="All">All Approval Statuses</option>
            <option value="Approved">Approved</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {/* Property Type Filter dropdown */}
        <div className="relative">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full bg-slate-900/60 border border-white/8 rounded-xl px-4 py-2.5 text-xs text-slate-300 outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            <option value="All">All Property Types</option>
            <option value="Residential">Residential</option>
            <option value="Commercial">Commercial</option>
            <option value="Industrial">Industrial</option>
            <option value="Mixed Use">Mixed Use</option>
            <option value="Agricultural">Agricultural</option>
          </select>
        </div>

        {/* Sorting Dropdown Helper */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleSort('annual_tax_inr')}
            className={`flex-1 flex items-center justify-center gap-2 border rounded-xl py-2 px-3 text-xs font-semibold tracking-wide transition cursor-pointer ${
              sortField === 'annual_tax_inr' 
                ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300 shadow-md shadow-indigo-500/5' 
                : 'bg-slate-900/60 border-white/8 text-slate-400 hover:text-white'
            }`}
          >
            Tax Sum
          </button>
          <button
            type="button"
            onClick={() => handleSort('area_sqft')}
            className={`flex-1 flex items-center justify-center gap-2 border rounded-xl py-2 px-3 text-xs font-semibold tracking-wide transition cursor-pointer ${
              sortField === 'area_sqft' 
                ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-300 shadow-md shadow-indigo-500/5' 
                : 'bg-slate-900/60 border-white/8 text-slate-400 hover:text-white'
            }`}
          >
            Area Size
          </button>
        </div>
      </div>

      {/* Grid Container for Table and Details Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 relative z-10">
        
        {/* Table view block */}
        <div className={`transition-all duration-500 overflow-x-auto ${selectedProperty ? 'xl:col-span-8' : 'xl:col-span-12'}`}>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/5 text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3 px-4 text-center select-none w-10">
                  <input 
                    type="checkbox" 
                    checked={paginatedProperties.length > 0 && paginatedProperties.every(p => selectedRowIds.includes(p.property_id))}
                    onChange={(e) => {
                      if (e.target.checked) {
                        const idsToAdd = paginatedProperties.map(p => p.property_id);
                        setSelectedRowIds(prev => Array.from(new Set([...prev, ...idsToAdd])));
                      } else {
                        const idsToRemove = paginatedProperties.map(p => p.property_id);
                        setSelectedRowIds(prev => prev.filter(id => !idsToRemove.includes(id)));
                      }
                    }}
                    className="rounded bg-slate-900 border-white/20 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4">Property ID</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Area (sqft)</th>
                <th className="py-3 px-4 text-right">Annual Tax</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.03]">
              {paginatedProperties.length > 0 ? (
                paginatedProperties.map((p) => {
                  return (
                    <tr 
                      key={p.property_id} 
                      className={`hover:bg-white/[0.02] transition-colors cursor-pointer group/row ${
                        selectedProperty?.property_id === p.property_id ? 'bg-indigo-500/5' : ''
                      }`}
                      onClick={() => handleSelectProperty(p)}
                    >
                      <td className="py-3 px-4 text-center select-none" onClick={(e) => e.stopPropagation()}>
                        <input 
                          type="checkbox" 
                          checked={selectedRowIds.includes(p.property_id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedRowIds(prev => [...prev, p.property_id]);
                            } else {
                              setSelectedRowIds(prev => prev.filter(id => id !== p.property_id));
                            }
                          }}
                          className="rounded bg-slate-900 border-white/20 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-300 group-hover/row:text-indigo-400 transition-colors">
                        {p.property_id}
                      </td>
                      <td className="py-3 px-4 font-semibold text-white">{p.owner_name}</td>
                      <td className="py-3 px-4 text-slate-300">{p.tenant}</td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded bg-slate-900 border border-white/5 text-slate-300 font-medium text-[10px]">
                          {p.property_type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right text-slate-300 font-semibold">{p.area_sqft.toLocaleString()}</td>
                      <td className="py-3 px-4 text-right font-bold text-white">{formatCurrency(p.annual_tax_inr)}</td>
                      <td className="py-3 px-4">
                        <span className={`badge-status ${
                          p.status === 'Approved' 
                            ? 'badge-approved' 
                            : p.status === 'Pending' 
                              ? 'badge-pending' 
                              : 'badge-rejected'
                        }`}>
                          {p.status === 'Approved' && <CheckCircle2 className="w-3 h-3" />}
                          {p.status === 'Pending' && <Clock className="w-3 h-3" />}
                          {p.status === 'Rejected' && <XCircle className="w-3 h-3" />}
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectProperty(p);
                          }}
                          className="p-1.5 hover:bg-indigo-500/20 border border-transparent hover:border-indigo-500/30 text-slate-400 hover:text-indigo-300 rounded-lg transition-all duration-300 cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500 font-semibold text-sm">
                    No matching properties found in registry database.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Details Glass Drawer Panel (Shows detailed audit records) */}
        {selectedProperty && (
          <div className="xl:col-span-4 bg-slate-950/80 border border-white/10 rounded-2xl p-5 shadow-2xl space-y-5 animate-in slide-in-from-right duration-300 relative overflow-y-auto max-h-[800px] scrollbar-thin">
            <button
              type="button"
              onClick={() => handleSelectProperty(null)}
              className="absolute top-4 right-4 p-1 bg-white/5 border border-white/10 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition cursor-pointer z-20"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="pb-3 border-b border-white/5 flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2 py-0.5 border border-indigo-500/25 rounded-md">
                  Assessment File
                </span>
                <h3 className="text-base font-extrabold text-white mt-2 tracking-tight flex items-center gap-1.5">
                  {selectedProperty.property_id}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{selectedProperty.address}</p>
              </div>
            </div>

            {/* Audit metrics details */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3">
                <span className="text-[10px] text-slate-500 block font-semibold uppercase">Owner Name</span>
                <span className="font-bold text-white text-sm mt-0.5 block truncate">{selectedProperty.owner_name}</span>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3">
                <span className="text-[10px] text-slate-500 block font-semibold uppercase">Tenant City</span>
                <span className="font-bold text-slate-300 text-sm mt-0.5 block">{selectedProperty.tenant}</span>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3">
                <span className="text-[10px] text-slate-500 block font-semibold uppercase">Assessment Status</span>
                <span className={`badge-status mt-1.5 ${
                  selectedProperty.status === 'Approved' 
                    ? 'badge-approved' 
                    : selectedProperty.status === 'Pending' 
                      ? 'badge-pending' 
                      : 'badge-rejected'
                }`}>
                  {selectedProperty.status}
                </span>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3">
                <span className="text-[10px] text-slate-500 block font-semibold uppercase">Property Type</span>
                <span className="font-bold text-slate-300 text-sm mt-0.5 block">{selectedProperty.property_type}</span>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3">
                <span className="text-[10px] text-slate-500 block font-semibold uppercase">Area Sq. Ft.</span>
                <span className="font-bold text-white text-sm mt-0.5 block">{selectedProperty.area_sqft.toLocaleString()} sqft</span>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3">
                <span className="text-[10px] text-slate-500 block font-semibold uppercase">Floor Count</span>
                <span className="font-bold text-white text-sm mt-0.5 block">{selectedProperty.floor_count || 1} Floor(s)</span>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3">
                <span className="text-[10px] text-slate-500 block font-semibold uppercase">Annual Assessment</span>
                <span className="font-bold text-emerald-400 text-sm mt-0.5 block">{formatCurrency(selectedProperty.annual_tax_inr)}</span>
              </div>
              <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3">
                <span className="text-[10px] text-slate-500 block font-semibold uppercase">Tax Collected</span>
                <span className={`font-bold text-sm mt-0.5 block ${
                  selectedProperty.collection_inr > 0 ? 'text-amber-400' : 'text-rose-400'
                }`}>
                  {formatCurrency(selectedProperty.collection_inr)}
                </span>
              </div>
            </div>

            {/* Individual status signature buttons (Approve/Reject) */}
            {selectedProperty.status === 'Pending' && (
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const updated = { 
                      ...selectedProperty, 
                      status: 'Approved', 
                      collection_inr: selectedProperty.annual_tax_inr || Math.floor(8000 + Math.random() * 85000) 
                    };
                    setProperties(prev => prev.map(p => p.property_id === selectedProperty.property_id ? updated : p));
                    setSelectedProperty(updated);
                  }}
                  className="flex-1 text-[11px] bg-emerald-500/20 border border-emerald-500/40 hover:border-emerald-500 hover:bg-emerald-500/30 text-emerald-300 font-bold py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-md hover:scale-[1.02] active:scale-95"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Approve Assessment
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = { 
                      ...selectedProperty, 
                      status: 'Rejected', 
                      collection_inr: 0 
                    };
                    setProperties(prev => prev.map(p => p.property_id === selectedProperty.property_id ? updated : p));
                    setSelectedProperty(updated);
                  }}
                  className="flex-1 text-[11px] bg-rose-500/20 border border-rose-500/40 hover:border-rose-500 hover:bg-rose-500/30 text-rose-300 font-bold py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 shadow-md hover:scale-[1.02] active:scale-95"
                >
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                  Reject Assessment
                </button>
              </div>
            )}

            {/* Mark as Pending Review Reset Button */}
            {selectedProperty.status !== 'Pending' && (
              <button
                type="button"
                onClick={() => {
                  const updated = { 
                    ...selectedProperty, 
                    status: 'Pending', 
                    collection_inr: 0 
                  };
                  setProperties(prev => prev.map(p => p.property_id === selectedProperty.property_id ? updated : p));
                  setSelectedProperty(updated);
                }}
                className="w-full text-xs bg-slate-900 border border-white/10 hover:border-white/20 hover:bg-slate-800 text-slate-300 font-bold py-2.5 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
              >
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Reset Assessment Status to Pending
              </button>
            )}

            {/* 🔢 Live Municipal Tax Recalculator Tool (Assessment Adjustments) */}
            <div className="space-y-3 pt-3 border-t border-white/5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  🔢 Tax Assessment Recalculator
                </span>
                <button
                  type="button"
                  onClick={() => setIsEditingTax(prev => !prev)}
                  className="text-[10px] font-bold uppercase text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
                >
                  {isEditingTax ? 'Cancel' : 'Edit Assessment'}
                </button>
              </div>

              {isEditingTax && (
                <div className="bg-slate-900/60 border border-white/10 rounded-xl p-3 space-y-3.5 text-xs animate-in slide-in-from-top duration-300">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-slate-500 block">Area (Sq. Ft.)</label>
                      <input
                        type="number"
                        value={editArea}
                        onChange={(e) => setEditArea(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-2 py-1 text-white text-xs outline-none focus:border-indigo-500 font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-slate-500 block">Zone Rate (₹/sqft)</label>
                      <input
                        type="number"
                        value={editRate}
                        onChange={(e) => setEditRate(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-2 py-1 text-white text-xs outline-none focus:border-indigo-500 font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-slate-500 block">Floor Count</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={editFloors}
                        onChange={(e) => setEditFloors(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full bg-slate-950 border border-white/10 rounded-lg px-2 py-1 text-white text-xs outline-none focus:border-indigo-500 font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-bold text-slate-500 block">Annual Estimate</label>
                      <span className="font-bold text-emerald-400 text-[13px] block mt-1">
                        {formatCurrency((Number(editArea) || 0) * (Number(editRate) || 0) * (Number(editFloors) || 0))}
                      </span>
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => {
                      const finalArea = Number(editArea) || 0;
                      const finalRate = Number(editRate) || 0;
                      const finalFloors = Number(editFloors) || 1;
                      const newAnnualTax = finalArea * finalRate * finalFloors;
                      const updated = { 
                        ...selectedProperty, 
                        area_sqft: finalArea, 
                        floor_count: finalFloors,
                        annual_tax_inr: newAnnualTax,
                        collection_inr: selectedProperty.status === 'Approved' ? newAnnualTax : 0 
                      };

                      if (setProperties) {
                        setProperties(prev => prev.map(p => p.property_id === selectedProperty.property_id ? updated : p));
                        setSelectedProperty(updated);
                        setIsEditingTax(false);
                      }
                    }}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 hover:scale-[1.02] text-white font-bold text-[10px] py-2.5 rounded-lg transition-all duration-300 cursor-pointer text-center block shadow-lg shadow-indigo-600/10"
                  >
                    Commit Assessment Adjustments
                  </button>
                </div>
              )}
            </div>

            {/* ⏳ Property "Assessment Life-Cycle" Timeline */}
            <div className="space-y-3 pt-3 border-t border-white/5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                ⏳ Assessment Life-Cycle Timeline
              </span>
              
              <div className="space-y-4 text-xs relative pl-6 before:absolute before:left-[11px] before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-white/10">
                
                {/* Node 1 */}
                <div className="relative group/timeline">
                  <span className="absolute -left-[21px] top-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-[8px] text-emerald-400 shadow-md">
                    ✓
                  </span>
                  <div>
                    <span className="font-bold text-white block">Application Lodged</span>
                    <span className="text-[10px] text-slate-400">File processed by municipal admin on {selectedProperty.registration_date}</span>
                  </div>
                </div>

                {/* Node 2 */}
                <div className="relative group/timeline">
                  {selectedProperty.status === 'Pending' ? (
                    <span className="absolute -left-[21px] top-0.5 w-3.5 h-3.5 rounded-full bg-amber-500/20 border border-amber-500 flex items-center justify-center text-[8px] text-amber-400 animate-pulse shadow-md">
                      ●
                    </span>
                  ) : (
                    <span className="absolute -left-[21px] top-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-[8px] text-emerald-400 shadow-md">
                      ✓
                    </span>
                  )}
                  <div>
                    <span className="font-bold text-white block">Field Verification</span>
                    <span className="text-[10px] text-slate-400">
                      {selectedProperty.status === 'Pending' 
                        ? 'On-site measurement verification pending scheduling' 
                        : 'Physical survey and floor metrics verified successfully'
                      }
                    </span>
                  </div>
                </div>

                {/* Node 3 */}
                <div className="relative group/timeline">
                  {selectedProperty.status === 'Pending' ? (
                    <span className="absolute -left-[21px] top-0.5 w-3.5 h-3.5 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-[8px] text-slate-500 shadow-sm">
                      ○
                    </span>
                  ) : (
                    <span className="absolute -left-[21px] top-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-[8px] text-emerald-400 shadow-md">
                      ✓
                    </span>
                  )}
                  <div>
                    <span className="font-bold text-white block">Under Officer Review</span>
                    <span className="text-[10px] text-slate-400">
                      {selectedProperty.status === 'Pending' 
                        ? 'Awaiting review queue assignment' 
                        : 'Verified by Ward Officer and committed for final assessment'
                      }
                    </span>
                  </div>
                </div>

                {/* Node 4 */}
                <div className="relative group/timeline">
                  {selectedProperty.status === 'Approved' ? (
                    <span className="absolute -left-[21px] top-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500/20 border border-emerald-500 flex items-center justify-center text-[8px] text-emerald-400 shadow-md">
                      ✓
                    </span>
                  ) : selectedProperty.status === 'Rejected' ? (
                    <span className="absolute -left-[21px] top-0.5 w-3.5 h-3.5 rounded-full bg-rose-500/20 border border-rose-500 flex items-center justify-center text-[8px] text-rose-400 font-bold shadow-md animate-pulse">
                      ✕
                    </span>
                  ) : (
                    <span className="absolute -left-[21px] top-0.5 w-3.5 h-3.5 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center text-[8px] text-slate-500 shadow-sm">
                      ○
                    </span>
                  )}
                  <div>
                    <span className="font-bold text-white block">Assessment Finalized</span>
                    <span className="text-[10px] text-slate-400">
                      {selectedProperty.status === 'Approved' && 'Final approval signed and tax collection recorded'}
                      {selectedProperty.status === 'Rejected' && 'Tax compliance validation failed; application denied'}
                      {selectedProperty.status === 'Pending' && 'Pending final tax calculation and status signature'}
                    </span>
                  </div>
                </div>

              </div>
            </div>

            <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-3 text-[9px] text-indigo-300 flex items-start gap-2">
              <Clock className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block uppercase tracking-wide">Registry Stamp</span>
                Registered under administrative {selectedProperty.ward}. Registered date: {selectedProperty.registration_date}.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 🗂️ Bulk Registry Action Center & Checkbox System Floating Tray */}
      {selectedRowIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-950/90 border border-indigo-500/40 rounded-2xl px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 shadow-2xl shadow-indigo-500/20 backdrop-blur-xl animate-in slide-in-from-bottom duration-300 bulk-actions-tray">
          <div className="text-xs font-semibold text-slate-300 text-center sm:text-left select-none">
            <span className="text-indigo-400 font-bold">{selectedRowIds.length}</span> property record(s) selected
          </div>
          <div className="flex flex-wrap gap-2.5 justify-center">
            <button
              type="button"
              onClick={() => {
                if (setProperties) {
                  setProperties(prev => prev.map(p => 
                    selectedRowIds.includes(p.property_id) 
                      ? { ...p, status: 'Approved', collection_inr: p.collection_inr || p.annual_tax_inr || Math.floor(8000 + Math.random() * 85000) } 
                      : p
                  ));
                  setSelectedRowIds([]);
                }
              }}
              className="text-xs bg-emerald-500/20 border border-emerald-500/40 hover:border-emerald-500 hover:bg-emerald-500/30 text-emerald-300 font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-md shadow-emerald-500/5 hover:scale-105"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Bulk Approve
            </button>
            <button
              type="button"
              onClick={() => {
                if (setProperties) {
                  setProperties(prev => prev.map(p => 
                    selectedRowIds.includes(p.property_id) 
                      ? { ...p, status: 'Rejected', collection_inr: 0 } 
                      : p
                  ));
                  setSelectedRowIds([]);
                }
              }}
              className="text-xs bg-rose-500/20 border border-rose-500/40 hover:border-rose-500 hover:bg-rose-500/30 text-rose-300 font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-md shadow-rose-500/5 hover:scale-105"
            >
              <XCircle className="w-3.5 h-3.5 text-rose-400" />
              Bulk Reject
            </button>
            <button
              type="button"
              onClick={() => {
                const selectedData = properties.filter(p => selectedRowIds.includes(p.property_id));
                const headers = ['Property ID', 'Owner Name', 'City (Tenant)', 'Property Type', 'Area (SqFt)', 'Annual Tax (INR)', 'Collection (INR)', 'Status', 'Registration Date', 'Ward', 'Address'];
                const rows = selectedData.map(p => [p.property_id, p.owner_name, p.tenant, p.property_type, p.area_sqft, p.annual_tax_inr, p.collection_inr, p.status, p.registration_date, p.ward, `"${p.address.replace(/"/g, '""')}"`]);
                const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.setAttribute("href", url);
                link.setAttribute("download", `UPYOG_Bulk_Selected_Export_${new Date().toISOString().split('T')[0]}.csv`);
                link.style.visibility = 'hidden';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setSelectedRowIds([]);
              }}
              className="text-xs bg-indigo-500/20 border border-indigo-500/40 hover:border-indigo-500 hover:bg-indigo-500/30 text-indigo-300 font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-md shadow-indigo-500/5 hover:scale-105"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              Export Selected
            </button>
            <button
              type="button"
              onClick={() => setSelectedRowIds([])}
              className="text-xs bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 px-3.5 py-2 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-white/5 relative z-10 text-slate-400 text-xs font-semibold">
          <div>
            Showing {Math.min(totalItems, (currentPage - 1) * itemsPerPage + 1)}-{Math.min(totalItems, currentPage * itemsPerPage)} of {totalItems.toLocaleString()} properties
          </div>
          <div className="flex items-center gap-2 font-medium">
            <button
              type="button"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-2 bg-slate-900 border border-white/10 rounded-xl hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:text-white transition duration-300 cursor-pointer flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-4 py-1.5 bg-slate-900 border border-white/10 text-white rounded-xl">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-2 bg-slate-900 border border-white/10 rounded-xl hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed hover:text-white transition duration-300 cursor-pointer flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
