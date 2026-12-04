import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Activity, 
  ClipboardList, 
  BarChart3, 
  Info, 
  Search, 
  Filter, 
  AlertTriangle, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight, 
  Settings, 
  Clock, 
  DollarSign, 
  ShieldAlert, 
  Wrench,
  FileText,
  HelpCircle,
  TrendingUp,
  Cpu
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_ML_API_URL || 'http://localhost:8000';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedEquipmentId, setSelectedEquipmentId] = useState(null);
  
  // Data States
  const [stats, setStats] = useState(null);
  const [equipment, setEquipment] = useState([]);
  const [modelInfo, setModelInfo] = useState(null);
  
  // Loading & Error States
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingEquipment, setLoadingEquipment] = useState(false);
  const [loadingPredict, setLoadingPredict] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [backendUp, setBackendUp] = useState(false);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterCustomOnly, setFilterCustomOnly] = useState(false);

  // Prediction Form State
  const [formData, setFormData] = useState({
    device_type: 'Defibrillator',
    age: 5,
    manufacturer: 'MedEquip',
    model: 'Model-650',
    country: 'France',
    maintenance_cost: 3000,
    downtime: 5.0,
    maintenance_frequency: 3,
    failure_event_count: 1,
    purchase_date: ''
  });
  const [predictionResult, setPredictionResult] = useState(null);

  // Fetch Stats & Health
  const checkBackendHealth = async () => {
    try {
      const res = await fetch(`${API_BASE}/health`);
      if (res.ok) {
        setBackendUp(true);
        return true;
      }
    } catch (e) {
      setBackendUp(false);
    }
    return false;
  };

  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const res = await fetch(`${API_BASE}/stats`);
      if (res.ok) {
        const data = await res.json();
        setStats(data);
        setErrorMsg(null);
      } else {
        setErrorMsg('Failed to fetch dashboard statistics.');
      }
    } catch (err) {
      setErrorMsg('FastAPI server is not responding. Please start the backend.');
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchEquipment = async () => {
    setLoadingEquipment(true);
    try {
      let url = `${API_BASE}/equipment?`;
      if (searchQuery) url += `search=${encodeURIComponent(searchQuery)}&`;
      if (filterType) url += `device_type=${encodeURIComponent(filterType)}&`;
      if (filterClass) url += `maintenance_class=${filterClass}&`;
      if (filterCustomOnly) url += `only_custom=true&`;
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setEquipment(data);
        setErrorMsg(null);
      } else {
        setErrorMsg('Failed to fetch equipment records.');
      }
    } catch (err) {
      setErrorMsg('FastAPI server is not responding.');
    } finally {
      setLoadingEquipment(false);
    }
  };

  const fetchModelInfo = async () => {
    try {
      const res = await fetch(`${API_BASE}/model-info`);
      if (res.ok) {
        const data = await res.json();
        setModelInfo(data);
      }
    } catch (err) {
      console.error('Error fetching model metadata', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      const isUp = await checkBackendHealth();
      if (isUp) {
        fetchStats();
        fetchEquipment();
        fetchModelInfo();
      } else {
        setErrorMsg('API Server offline. Start FastAPI backend (uvicorn ml.api.main:app) first.');
      }
    };
    init();
  }, []);

  // Trigger search/filters
  useEffect(() => {
    if (backendUp) {
      fetchEquipment();
    }
  }, [searchQuery, filterType, filterClass, filterCustomOnly]);

  // Handle Predict Submit
  const handlePredictSubmit = async (e) => {
    e.preventDefault();
    
    // Client-side validations
    if (formData.age < 0) {
      setErrorMsg("Device Age cannot be negative.");
      return;
    }
    if (formData.maintenance_cost < 0) {
      setErrorMsg("Maintenance Cost cannot be negative.");
      return;
    }
    if (formData.downtime < 0) {
      setErrorMsg("Downtime cannot be negative.");
      return;
    }
    if (formData.maintenance_frequency < 0) {
      setErrorMsg("Maintenance Frequency cannot be negative.");
      return;
    }
    if (formData.failure_event_count < 0) {
      setErrorMsg("Failure Event Count cannot be negative.");
      return;
    }

    setLoadingPredict(true);
    setErrorMsg(null);
    console.log("React Form Data Payload before sending:", formData);
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      if (res.ok) {
        const data = await res.json();
        setPredictionResult(data);
        // Refresh dashboard statistics
        fetchStats();
      } else {
        const errDetail = await res.json();
        setErrorMsg(errDetail.detail || 'Prediction failed.');
      }
    } catch (err) {
      setErrorMsg('FastAPI service is unavailable. Please verify uvicorn is running.');
    } finally {
      setLoadingPredict(false);
    }
  };

  // Navigate to Equipment Details
  const viewEquipmentDetail = (id) => {
    setSelectedEquipmentId(id);
    setActiveTab('equipment-detail');
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col justify-between shrink-0">
        <div>
          {/* Brand Logo Header */}
          <div className="p-6 border-b border-slate-800 flex items-center gap-3">
            <div className="p-2 bg-sky-500 text-white rounded-lg shadow-lg shadow-sky-500/20">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-extrabold text-xl tracking-tight text-white">MedPredict</h1>
              <p className="text-[10px] text-sky-400 font-semibold tracking-wider uppercase">AI Maintenance Support</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <button 
              onClick={() => { setActiveTab('dashboard'); setSelectedEquipmentId(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${activeTab === 'dashboard' ? 'bg-sky-600 text-white shadow-md shadow-sky-600/10' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </button>
            <button 
              onClick={() => { setActiveTab('predict'); setSelectedEquipmentId(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${activeTab === 'predict' ? 'bg-sky-600 text-white shadow-md shadow-sky-600/10' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
              <Activity className="h-4 w-4" />
              Predict Equipment
            </button>
            <button 
              onClick={() => { setActiveTab('equipment'); setSelectedEquipmentId(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${activeTab === 'equipment' ? 'bg-sky-600 text-white shadow-md shadow-sky-600/10' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
              <ClipboardList className="h-4 w-4" />
              Equipment Inventory
            </button>
            <button 
              onClick={() => { setActiveTab('performance'); setSelectedEquipmentId(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${activeTab === 'performance' ? 'bg-sky-600 text-white shadow-md shadow-sky-600/10' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
              <BarChart3 className="h-4 w-4" />
              Model Performance
            </button>
            <button 
              onClick={() => { setActiveTab('about'); setSelectedEquipmentId(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${activeTab === 'about' ? 'bg-sky-600 text-white shadow-md shadow-sky-600/10' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
              <Info className="h-4 w-4" />
              About Project
            </button>
          </nav>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 text-xs text-slate-500">
          <div className="flex items-center gap-2 mb-1">
            <span className={`h-2.5 w-2.5 rounded-full ${backendUp ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="font-semibold text-slate-400">{backendUp ? "API Service Online" : "API Offline"}</span>
          </div>
          <p className="text-[10px]">Hackathon Prototype v1.0</p>
        </div>
      </aside>

      {/* Main Body */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Navbar */}
        <header className="bg-white border-b border-slate-200 h-16 shrink-0 flex items-center justify-between px-8">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              {activeTab === 'dashboard' && 'Dashboard Overview'}
              {activeTab === 'predict' && 'Equipment Maintenance Classifier'}
              {activeTab === 'equipment' && 'Medical Device Registry'}
              {activeTab === 'equipment-detail' && 'Equipment Maintenance Profile'}
              {activeTab === 'performance' && 'Model Insights & Metrics'}
              {activeTab === 'about' && 'Project Foundations'}
            </h2>
            <p className="text-xs text-slate-500">MedPredict AI Decision Support System</p>
          </div>
          
          {/* Header Action / Indicator */}
          <div className="text-xs bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 font-medium">
            System Environment: <span className="text-sky-600 font-bold">Local Host</span>
          </div>
        </header>

        {/* Dynamic Page Container */}
        <main className="flex-grow p-8 overflow-y-auto">
          {/* Global Error Banner */}
          {errorMsg && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg mb-6 flex items-start gap-3 shadow-sm">
              <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-red-800">System Notification</h4>
                <p className="text-xs text-red-700">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                  <div className="p-3 bg-slate-100 text-slate-700 rounded-lg">
                    <ClipboardList className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Equipment</p>
                    <p className="text-2xl font-black text-slate-800">{stats ? stats.total_equipment : '0'}</p>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                  <div className="p-3 bg-sky-50 text-sky-600 rounded-lg">
                    <Activity className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Predictions</p>
                    <p className="text-2xl font-black text-sky-600">{stats ? stats.total_predictions : '0'}</p>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4 border-l-4 border-l-emerald-500">
                  <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Class 1 (Low)</p>
                    <p className="text-2xl font-black text-emerald-600">{stats ? stats.class_1_count : '0'}</p>
                    {stats && stats.pred_class_1_count > 0 && (
                      <span className="text-[10px] font-bold text-sky-600 mt-0.5 block">+{stats.pred_class_1_count} Live Predictions</span>
                    )}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4 border-l-4 border-l-amber-500">
                  <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
                    <AlertTriangle className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Class 2 (Med)</p>
                    <p className="text-2xl font-black text-amber-600">{stats ? stats.class_2_count : '0'}</p>
                    {stats && stats.pred_class_2_count > 0 && (
                      <span className="text-[10px] font-bold text-sky-600 mt-0.5 block">+{stats.pred_class_2_count} Live Predictions</span>
                    )}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4 border-l-4 border-l-red-500">
                  <div className="p-3 bg-red-50 text-red-600 rounded-lg">
                    <ShieldAlert className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Class 3 (High)</p>
                    <p className="text-2xl font-black text-red-600">{stats ? stats.class_3_count : '0'}</p>
                    {stats && stats.pred_class_3_count > 0 && (
                      <span className="text-[10px] font-bold text-sky-600 mt-0.5 block">+{stats.pred_class_3_count} Live Predictions</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Charts Panel */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Visual 1: Class Distribution */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider mb-6 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-sky-500" />
                    Maintenance Class Distribution
                  </h3>
                  {stats ? (
                    <div className="space-y-4">
                      {['1', '2', '3'].map((cls) => {
                        const count = stats.class_distribution[cls] || 0;
                        const total = stats.class_1_count + stats.class_2_count + stats.class_3_count;
                        const pct = total > 0 ? (count / total) * 100 : 0;
                        const colorClass = cls === '1' ? 'bg-emerald-500' : cls === '2' ? 'bg-amber-500' : 'bg-red-500';
                        return (
                          <div key={cls}>
                            <div className="flex justify-between text-xs font-semibold mb-1">
                              <span className="text-slate-600">Class {cls} {cls === '3' && '(High Priority)'} {cls === '2' && '(Medium Priority)'} {cls === '1' && '(Routine)'}</span>
                              <span className="text-slate-800">{count} Devices ({pct.toFixed(1)}%)</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-3">
                              <div className={`${colorClass} h-3 rounded-full`} style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-xs">No distribution data loaded.</p>
                  )}
                </div>

                {/* Visual 2: Equipment Types Distribution */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider mb-6 flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-sky-500" />
                    Equipment Type Distribution
                  </h3>
                  {stats ? (
                    <div className="grid grid-cols-2 gap-4">
                      {Object.entries(stats.device_type_distribution).map(([type, count]) => {
                        const total = stats.total_equipment;
                        const pct = (count / total) * 100;
                        return (
                          <div key={type} className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                            <p className="text-xs font-bold text-slate-600 truncate">{type}</p>
                            <p className="text-lg font-black text-slate-800">{count}</p>
                            <div className="w-full bg-slate-200 rounded-full h-1.5 mt-1.5">
                              <div className="bg-sky-500 h-1.5 rounded-full" style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-xs">No type distribution data loaded.</p>
                  )}
                </div>
              </div>

              {/* High Priority Equipment Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-base">High-Priority Alert Equipment</h3>
                    <p className="text-xs text-slate-500">Critical equipment labeled Class 3 (High Maintenance Risk)</p>
                  </div>
                  <button 
                    onClick={() => { setActiveTab('equipment'); setFilterClass('3'); }}
                    className="text-xs text-sky-600 hover:text-sky-700 font-bold flex items-center gap-1"
                  >
                    View All Class 3 Inventory <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-[10px] uppercase font-bold tracking-wider">
                        <th className="px-6 py-3.5">Device ID</th>
                        <th className="px-6 py-3.5">Device Type</th>
                        <th className="px-6 py-3.5">Age</th>
                        <th className="px-6 py-3.5">Maintenance Class</th>
                        <th className="px-6 py-3.5">Maintenance Cost</th>
                        <th className="px-6 py-3.5">Downtime</th>
                        <th className="px-6 py-3.5 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs">
                      {equipment
                        .filter(eq => eq.Maintenance_Class === 3)
                        .slice(0, 5)
                        .map((eq) => (
                          <tr key={eq.Device_ID} className="hover:bg-slate-50/50">
                            <td className="px-6 py-4 font-mono font-bold text-slate-800">{eq.Device_ID}</td>
                            <td className="px-6 py-4 font-semibold text-slate-700">{eq.Device_Type}</td>
                            <td className="px-6 py-4 text-slate-600">{eq.Age} yrs</td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                                <ShieldAlert className="h-3 w-3" /> Class 3 (High)
                              </span>
                            </td>
                            <td className="px-6 py-4 font-medium text-slate-700">${eq.Maintenance_Cost.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                            <td className="px-6 py-4 text-slate-600">{eq.Downtime.toFixed(1)} hrs</td>
                            <td className="px-6 py-4 text-center">
                              <button 
                                onClick={() => viewEquipmentDetail(eq.Device_ID)}
                                className="text-sky-600 hover:text-sky-800 font-bold"
                              >
                                View Details
                              </button>
                            </td>
                          </tr>
                      ))}
                      {equipment.filter(eq => eq.Maintenance_Class === 3).length === 0 && (
                        <tr>
                          <td colSpan="7" className="text-center py-6 text-slate-400">No high priority equipment found in registry.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PREDICT EQUIPMENT */}
          {activeTab === 'predict' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Prediction Inputs Form */}
              <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-base">Predict Maintenance Priority</h3>
                  <p className="text-xs text-slate-500">Enter device parameters to execute classification via the Gradient Boosting pipeline.</p>
                </div>

                <form onSubmit={handlePredictSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Device Type *</label>
                    <select 
                      value={formData.device_type}
                      onChange={(e) => setFormData({...formData, device_type: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value="Defibrillator">Defibrillator</option>
                      <option value="Infusion Pump">Infusion Pump</option>
                      <option value="MRI Scanner">MRI Scanner</option>
                      <option value="X-Ray Machine">X-Ray Machine</option>
                      <option value="CT Scanner">CT Scanner</option>
                      <option value="PET Scanner">PET Scanner</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Age (Years) *</label>
                    <input 
                      type="number" 
                      required
                      min="0"
                      value={formData.age}
                      onChange={(e) => setFormData({...formData, age: parseFloat(e.target.value)})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Manufacturer *</label>
                    <select 
                      value={formData.manufacturer}
                      onChange={(e) => setFormData({...formData, manufacturer: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value="CardioSync">CardioSync</option>
                      <option value="MedEquip">MedEquip</option>
                      <option value="ImagingTech">ImagingTech</option>
                      <option value="RescueTech">RescueTech</option>
                      <option value="UltraMed">UltraMed</option>
                      <option value="ScanPro">ScanPro</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Model *</label>
                    <select 
                      value={formData.model}
                      onChange={(e) => setFormData({...formData, model: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value="Model-100">Model-100</option>
                      <option value="Model-150">Model-150</option>
                      <option value="Model-200">Model-200</option>
                      <option value="Model-250">Model-250</option>
                      <option value="Model-300">Model-300</option>
                      <option value="Model-350">Model-350</option>
                      <option value="Model-400">Model-400</option>
                      <option value="Model-450">Model-450</option>
                      <option value="Model-500">Model-500</option>
                      <option value="Model-550">Model-550</option>
                      <option value="Model-600">Model-600</option>
                      <option value="Model-650">Model-650</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Country of Deployment *</label>
                    <select 
                      value={formData.country}
                      onChange={(e) => setFormData({...formData, country: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value="Canada">Canada</option>
                      <option value="France">France</option>
                      <option value="Italy">Italy</option>
                      <option value="Japan">Japan</option>
                      <option value="UK">UK</option>
                      <option value="USA">USA</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Maintenance Cost (USD) *</label>
                    <input 
                      type="number" 
                      required
                      min="0"
                      value={formData.maintenance_cost}
                      onChange={(e) => setFormData({...formData, maintenance_cost: parseFloat(e.target.value)})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Downtime (Hours) *</label>
                    <input 
                      type="number" 
                      required
                      min="0"
                      value={formData.downtime}
                      onChange={(e) => setFormData({...formData, downtime: parseFloat(e.target.value)})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Maintenance Frequency (Visits/Year) *</label>
                    <input 
                      type="number" 
                      required
                      min="0"
                      value={formData.maintenance_frequency}
                      onChange={(e) => setFormData({...formData, maintenance_frequency: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Failure Event Count (Historical) *</label>
                    <input 
                      type="number" 
                      required
                      min="0"
                      value={formData.failure_event_count}
                      onChange={(e) => setFormData({...formData, failure_event_count: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Purchase Date (Optional)</label>
                    <input 
                      type="date" 
                      value={formData.purchase_date}
                      onChange={(e) => setFormData({...formData, purchase_date: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div className="md:col-span-2 pt-4">
                    <button 
                      type="submit" 
                      disabled={loadingPredict}
                      className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-3 px-6 rounded-lg text-xs uppercase tracking-wider shadow-lg shadow-sky-600/10 transition duration-150 disabled:opacity-50"
                    >
                      {loadingPredict ? "CLASSIFYING..." : "PREDICT MAINTENANCE CLASS"}
                    </button>
                  </div>
                </form>
              </div>

              {/* Prediction Results Panel */}
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-base">Prediction Output</h3>
                    <p className="text-xs text-slate-500">Classification results and risk profile</p>
                  </div>

                  {predictionResult ? (
                    <div className="space-y-6 animate-fade-in">
                      {/* Labeled output */}
                      <div className="text-center p-6 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                        <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Predicted Class</p>
                        
                        {predictionResult.predicted_class === 1 && (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="h-4 w-4" /> CLASS 1
                            </span>
                            <p className="text-xs font-bold text-emerald-600">Routine Maintenance Priority</p>
                          </div>
                        )}
                        {predictionResult.predicted_class === 2 && (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-black bg-amber-100 text-amber-800 border border-amber-200">
                              <AlertTriangle className="h-4 w-4" /> CLASS 2
                            </span>
                            <p className="text-xs font-bold text-amber-600">Medium Maintenance Priority</p>
                          </div>
                        )}
                        {predictionResult.predicted_class === 3 && (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-black bg-red-100 text-red-800 border border-red-200">
                              <ShieldAlert className="h-4 w-4" /> CLASS 3
                            </span>
                            <p className="text-xs font-bold text-red-600">High Maintenance Priority</p>
                          </div>
                        )}

                        <div className="pt-2 text-xs text-slate-600">
                          Confidence Level: <span className="font-bold text-slate-800">{(predictionResult.confidence * 100).toFixed(1)}%</span>
                        </div>
                      </div>

                      {/* Probabilities distribution */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-2">Class Probabilities</h4>
                        {Object.entries(predictionResult.class_probabilities).map(([cls, val]) => {
                          const percent = val * 100;
                          const color = cls === '1' ? 'bg-emerald-500' : cls === '2' ? 'bg-amber-500' : 'bg-red-500';
                          return (
                            <div key={cls}>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-slate-600 font-semibold">Class {cls}</span>
                                <span className="text-slate-800 font-bold">{percent.toFixed(1)}%</span>
                              </div>
                              <div className="w-full bg-slate-100 rounded-full h-2">
                                <div className={`${color} h-2 rounded-full`} style={{ width: `${percent}%` }}></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Factor Explanations */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-2">Important Predictive Factors</h4>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          {Object.entries(predictionResult.important_factors).map(([factor, level]) => (
                            <div key={factor} className="p-2 border border-slate-100 rounded-lg bg-slate-50/50">
                              <p className="text-[10px] font-bold text-slate-500 truncate">{factor}</p>
                              <p className={`font-black ${level === 'High' ? 'text-rose-600' : level === 'Medium' ? 'text-amber-600' : 'text-emerald-600'}`}>{level}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Rule Recommendations */}
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-2">Recommended Preventive Actions</h4>
                        <ul className="space-y-2 text-xs text-slate-600">
                          {predictionResult.recommendations.map((rec, idx) => (
                            <li key={idx} className="flex gap-2 items-start">
                              <span className="text-sky-500 shrink-0 mt-1">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Labeled Disclaimer */}
                      <div className="text-[10px] bg-slate-50 text-slate-500 leading-relaxed border border-slate-200 rounded-lg p-3 italic">
                        {predictionResult.disclaimer}
                      </div>

                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                      <HelpCircle className="h-10 w-10 text-slate-300 mb-2" />
                      <p className="text-xs">Submit the form parameters to run predictive classification.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: EQUIPMENT INVENTORY */}
          {activeTab === 'equipment' && (
            <div className="space-y-6">
              {/* Search and Filters Header */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Search Registry</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input 
                      type="text" 
                      placeholder="Search ID, type, make..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-4 py-2 w-full border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Device Type</label>
                  <select 
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="">All Types</option>
                    <option value="Defibrillator">Defibrillator</option>
                    <option value="Infusion Pump">Infusion Pump</option>
                    <option value="MRI Scanner">MRI Scanner</option>
                    <option value="X-Ray Machine">X-Ray Machine</option>
                    <option value="CT Scanner">CT Scanner</option>
                    <option value="PET Scanner">PET Scanner</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Maintenance Class</label>
                  <select 
                    value={filterClass}
                    onChange={(e) => setFilterClass(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="">All Classes</option>
                    <option value="1">Class 1 (Routine)</option>
                    <option value="2">Class 2 (Medium)</option>
                    <option value="3">Class 3 (High)</option>
                  </select>
                </div>

                <div className="flex items-center pb-2">
                  <input 
                    type="checkbox"
                    id="custom-only"
                    checked={filterCustomOnly}
                    onChange={(e) => setFilterCustomOnly(e.target.checked)}
                    className="h-4 w-4 text-sky-600 focus:ring-sky-500 border-slate-300 rounded"
                  />
                  <label htmlFor="custom-only" className="ml-2 text-xs font-bold text-slate-600 cursor-pointer">
                    Predictions Only
                  </label>
                </div>
              </div>

              {/* Equipment Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  {loadingEquipment ? (
                    <div className="text-center py-12 text-slate-400 text-xs">Loading device inventory registry...</div>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-[10px] uppercase font-bold tracking-wider">
                          <th className="px-6 py-3.5">Device ID</th>
                          <th className="px-6 py-3.5">Type</th>
                          <th className="px-6 py-3.5">Manufacturer / Model</th>
                          <th className="px-6 py-3.5 text-center">Class</th>
                          <th className="px-6 py-3.5">Cost</th>
                          <th className="px-6 py-3.5">Downtime</th>
                          <th className="px-6 py-3.5">Failures</th>
                          <th className="px-6 py-3.5 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-xs">
                        {equipment.map((eq) => (
                          <tr key={eq.Device_ID} className="hover:bg-slate-50/50">
                            <td className="px-6 py-4 font-mono font-bold text-slate-800 flex items-center gap-1.5">
                              {eq.Device_ID}
                              {eq.is_custom_prediction && (
                                <span className="px-1.5 py-0.5 rounded text-[8px] bg-sky-100 text-sky-800 border border-sky-200 uppercase font-extrabold tracking-wide">
                                  Pred
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 font-semibold text-slate-700">{eq.Device_Type}</td>
                            <td className="px-6 py-4 text-slate-500">{eq.Manufacturer} <span className="text-slate-400 text-[10px]">({eq.Model})</span></td>
                            <td className="px-6 py-4 text-center">
                              {eq.Maintenance_Class === 1 && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">Class 1</span>
                              )}
                              {eq.Maintenance_Class === 2 && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">Class 2</span>
                              )}
                              {eq.Maintenance_Class === 3 && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">Class 3</span>
                              )}
                            </td>
                            <td className="px-6 py-4 font-medium text-slate-700">${eq.Maintenance_Cost.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                            <td className="px-6 py-4 text-slate-600">{eq.Downtime.toFixed(1)} hrs</td>
                            <td className="px-6 py-4 text-slate-600 text-center font-bold">{eq.Failure_Event_Count}</td>
                            <td className="px-6 py-4 text-center">
                              <button 
                                onClick={() => viewEquipmentDetail(eq.Device_ID)}
                                className="text-sky-600 hover:text-sky-800 font-bold"
                              >
                                View Details
                              </button>
                            </td>
                          </tr>
                        ))}
                        {equipment.length === 0 && (
                          <tr>
                            <td colSpan="8" className="text-center py-12 text-slate-400 text-xs">No records found matching filters.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3.5: EQUIPMENT DETAILS */}
          {activeTab === 'equipment-detail' && (
            <EquipmentDetailTab 
              deviceId={selectedEquipmentId} 
              onBack={() => setActiveTab('equipment')} 
            />
          )}

          {/* TAB 4: MODEL PERFORMANCE */}
          {activeTab === 'performance' && (
            <div className="space-y-8">
              {/* Performance Stats banner */}
              <div className="bg-gradient-to-r from-sky-800 to-sky-900 text-white rounded-xl border border-sky-950 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm">
                <div>
                  <h3 className="font-extrabold text-lg">Gradient Boosting Classifier (Selected Best Model)</h3>
                  <p className="text-xs text-sky-200">Trained on 80% split (3,319 records) and evaluated on 20% stratified test set (830 records).</p>
                </div>
                {modelInfo && (
                  <div className="flex gap-6 text-center text-white font-black">
                    <div>
                      <p className="text-[10px] text-sky-300 font-semibold uppercase tracking-wider">Accuracy</p>
                      <p className="text-xl">{(modelInfo.metadata.accuracy * 100).toFixed(1)}%</p>
                    </div>
                    <div className="border-l border-sky-700 pl-6">
                      <p className="text-[10px] text-sky-300 font-semibold uppercase tracking-wider">F1 Score</p>
                      <p className="text-xl">{(modelInfo.metadata.f1_score * 100).toFixed(1)}%</p>
                    </div>
                    <div className="border-l border-sky-700 pl-6">
                      <p className="text-[10px] text-sky-300 font-semibold uppercase tracking-wider">ROC-AUC</p>
                      <p className="text-xl">{(modelInfo.metadata.auc_score * 100).toFixed(1)}%</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Metric explanations */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
                  <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Accuracy</h4>
                  <p className="text-xs text-slate-500">"Percentage of test records classified correctly." Measures overall correctness across all classes.</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
                  <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Precision</h4>
                  <p className="text-xs text-slate-500">"Out of all predicted items for a class, how many were actually correct." Lowers false positive priority signals.</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
                  <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Recall</h4>
                  <p className="text-xs text-slate-500">"Out of all actual items in a class, how many were classified." Lowers false negatives (missed high risk failures).</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
                  <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">ROC-AUC</h4>
                  <p className="text-xs text-slate-500">"Measures how well the model separates the classes." A score of 1.0 represents a perfect multi-class discriminator.</p>
                </div>
              </div>

              {/* Model Comparison Table */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-200 bg-slate-50/70">
                  <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Cross-Model Pipeline Comparison</h3>
                  <p className="text-xs text-slate-500">Performance metrics computed strictly using the 20% test split.</p>
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 text-[10px] uppercase font-bold tracking-wider">
                      <th className="px-6 py-3.5">Model Model</th>
                      <th className="px-6 py-3.5 text-center">Accuracy</th>
                      <th className="px-6 py-3.5 text-center">Precision</th>
                      <th className="px-6 py-3.5 text-center">Recall</th>
                      <th className="px-6 py-3.5 text-center">F1 Score</th>
                      <th className="px-6 py-3.5 text-center">ROC-AUC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    <tr>
                      <td className="px-6 py-4 font-bold text-slate-800">Gradient Boosting (Selected)</td>
                      <td className="px-6 py-4 text-center font-semibold text-slate-700">75.90%</td>
                      <td className="px-6 py-4 text-center text-slate-600">76.05%</td>
                      <td className="px-6 py-4 text-center text-slate-600">75.92%</td>
                      <td className="px-6 py-4 text-center font-bold text-sky-600">75.79%</td>
                      <td className="px-6 py-4 text-center font-semibold text-emerald-600">90.13%</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-4 font-semibold text-slate-700">Random Forest</td>
                      <td className="px-6 py-4 text-center text-slate-600">75.54%</td>
                      <td className="px-6 py-4 text-center text-slate-600">75.54%</td>
                      <td className="px-6 py-4 text-center text-slate-600">75.54%</td>
                      <td className="px-6 py-4 text-center text-slate-600">75.17%</td>
                      <td className="px-6 py-4 text-center text-slate-600">88.45%</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-4 font-semibold text-slate-700">Logistic Regression</td>
                      <td className="px-6 py-4 text-center text-slate-600">70.72%</td>
                      <td className="px-6 py-4 text-center text-slate-600">70.72%</td>
                      <td className="px-6 py-4 text-center text-slate-600">70.72%</td>
                      <td className="px-6 py-4 text-center text-slate-600">70.66%</td>
                      <td className="px-6 py-4 text-center text-slate-600">87.04%</td>
                    </tr>
                    <tr>
                      <td className="px-6 py-4 font-semibold text-slate-700">Decision Tree</td>
                      <td className="px-6 py-4 text-center text-slate-600">66.27%</td>
                      <td className="px-6 py-4 text-center text-slate-600">66.27%</td>
                      <td className="px-6 py-4 text-center text-slate-600">66.27%</td>
                      <td className="px-6 py-4 text-center text-slate-600">66.07%</td>
                      <td className="px-6 py-4 text-center text-slate-600">74.70%</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Charts breakdown Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Visual block: Confusion Matrix & ROC curves */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
                  <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider pb-2 border-b border-slate-100">Confusion Matrix Evaluation</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    The model binned exactly 33.3% of the balanced class sets. Gradient Boosting demonstrated robust diagonal concentration showing strong prediction consistency across all 3 classes.
                  </p>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center">
                    <img 
                      src={`${API_BASE}/reports/confusion_matrix.png`} 
                      onError={(e) => { e.target.src = 'https://placehold.co/600x400?text=Confusion+Matrix+Generated' }}
                      alt="Confusion Matrix" 
                      className="max-h-72 w-auto border border-slate-200 rounded-lg shadow-sm" 
                    />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
                  <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider pb-2 border-b border-slate-100">Receiver Operating Characteristic (ROC)</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    One-Vs-Rest ROC profiles displaying area under the curve (AUC). All individual class indicators exceeded 0.88, demonstrating highly resilient discriminatory capacity.
                  </p>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center">
                    <img 
                      src={`${API_BASE}/reports/roc_curve.png`}
                      onError={(e) => { e.target.src = 'https://placehold.co/600x400?text=ROC+Curves+Generated' }} 
                      alt="ROC Curve" 
                      className="max-h-72 w-auto border border-slate-200 rounded-lg shadow-sm" 
                    />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4 lg:col-span-2">
                  <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider pb-2 border-b border-slate-100">Important Predictive Features (Top Factors)</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Relative feature importances extracted from the tree nodes. In order, <span className="font-bold text-slate-700">Maintenance Cost</span>, <span className="font-bold text-slate-700">Downtime</span>, and <span className="font-bold text-slate-700">Age</span> were identified by the pipeline as the most important indicators.
                  </p>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center">
                    <img 
                      src={`${API_BASE}/reports/feature_importance.png`}
                      onError={(e) => { e.target.src = 'https://placehold.co/600x400?text=Feature+Importance+Generated' }} 
                      alt="Feature Importance" 
                      className="max-h-96 w-auto border border-slate-200 rounded-lg shadow-sm" 
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ABOUT */}
          {activeTab === 'about' && (
            <div className="max-w-4xl bg-white p-8 rounded-xl border border-slate-200 shadow-sm space-y-8">
              <div className="space-y-3">
                <h3 className="font-black text-slate-800 text-2xl">About MedPredict</h3>
                <p className="text-xs text-sky-600 font-semibold uppercase tracking-wider">Healthcare Predictive Maintenance Decisions</p>
              </div>

              {/* Pitch section */}
              <div className="p-6 bg-slate-50 border-l-4 border-l-sky-500 rounded-r-xl space-y-3">
                <h4 className="font-extrabold text-slate-800 text-sm">The MedPredict Mission</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  "Medical equipment failure can cause downtime, unexpected maintenance costs, and operational problems for healthcare organizations.
                  MedPredict uses historical equipment and maintenance data to predict the maintenance class of medical equipment before maintenance teams make their next decision.
                  Instead of simply predicting a class, our system explains important predictive factors and provides a preventive-maintenance recommendation.
                  Our future enhancement is NLP-based analysis of technician maintenance reports, allowing the system to use both structured equipment data and unstructured maintenance information."
                </p>
              </div>

              {/* Problem/Solution */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
                <div className="space-y-2">
                  <h4 className="font-extrabold text-slate-800 uppercase tracking-wider">The Problem</h4>
                  <p className="text-slate-600 leading-relaxed">
                    Modern clinical facilities manage thousands of critical assets (ventilators, MRI scanners, defibrillators) with complex maintenance schedules. 
                    Unscheduled equipment downtime is costly and compromises patient care workflows, forcing maintenance teams into a reactive, high-stress cycle.
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-extrabold text-slate-800 uppercase tracking-wider">Our Solution</h4>
                  <p className="text-slate-600 leading-relaxed">
                    MedPredict aggregates structured service metrics (costs, downtime, age, failure count) to train an ensemble classifier model. 
                    By calculating predictive class thresholds and scanning historic technician text logs, hospital engineering departments gain proactive warning indicators.
                  </p>
                </div>
              </div>

              {/* Technical Foundations */}
              <div className="space-y-3">
                <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-xs">Research & Technical Foundations</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  The prototype concept is inspired by academic research into machine-learning frameworks for clinical device fail-state classification. 
                  Our pipeline implements a <span className="font-bold">Gradient Boosting Classifier</span> achieving <span className="font-bold">75.9% F1-Score</span>, integrated with basic <span className="font-bold">NLP keyword extraction</span> to process unstructured engineering notes.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2 text-center font-bold text-[10px] uppercase text-slate-700">
                  <div className="p-3 bg-slate-100 rounded-lg">React + Vite</div>
                  <div className="p-3 bg-slate-100 rounded-lg">Tailwind CSS</div>
                  <div className="p-3 bg-slate-100 rounded-lg">FastAPI Backend</div>
                  <div className="p-3 bg-slate-100 rounded-lg">Scikit-Learn</div>
                  <div className="p-3 bg-slate-100 rounded-lg">Pandas / Numpy</div>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="p-4 bg-amber-50 text-amber-800 text-[10px] leading-relaxed border border-amber-200 rounded-lg flex gap-3 items-start">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-bold">Regulatory & Safety Disclaimer</h5>
                  <p className="mt-0.5">
                    MedPredict is a research/hackathon prototype intended solely for maintenance decision support. 
                    Predictions are generated from historical dataset distributions and are not a substitute for certified biomedical engineering inspection, 
                    manufacturer guidelines, regulatory safety requirements, or clinical judgment. It does not predict patient outcomes.
                  </p>
                </div>
              </div>

            </div>
          )}

        </main>
      </div>
    </div>
  );
}

// Subcomponent: Equipment Detail page
function EquipmentDetailTab({ deviceId, onBack }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/equipment/${deviceId}`);
        if (res.ok) {
          const data = await res.json();
          setDetail(data);
        } else {
          setErrorMsg('Failed to load device details.');
        }
      } catch (err) {
        setErrorMsg('Network error connecting to API server.');
      } finally {
        setLoading(false);
      }
    };
    if (deviceId) {
      fetchDetail();
    }
  }, [deviceId]);

  if (loading) return <div className="text-slate-400 text-xs py-12 text-center">Loading equipment record detail profile...</div>;
  if (errorMsg) return <div className="text-red-500 text-xs py-12 text-center">{errorMsg}</div>;
  if (!detail) return null;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Back button */}
      <button 
        onClick={onBack}
        className="text-xs font-bold text-sky-600 hover:text-sky-700 flex items-center gap-1"
      >
        ← Back to Registry List
      </button>

      {/* Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: General Attributes */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex justify-between items-start border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-mono font-bold text-slate-800 text-lg flex items-center gap-2">
                {detail.Device_ID}
                {detail.is_custom_prediction && (
                  <span className="px-1.5 py-0.5 rounded text-[8px] bg-sky-100 text-sky-800 border border-sky-200 uppercase font-extrabold tracking-wide">
                    Custom Pred
                  </span>
                )}
              </h3>
              <p className="text-xs font-bold text-sky-600">{detail.Device_Type}</p>
            </div>
            {/* Labeled priority */}
            <div>
              {detail.Maintenance_Class === 1 && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">Class 1 (Routine)</span>
              )}
              {detail.Maintenance_Class === 2 && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">Class 2 (Medium)</span>
              )}
              {detail.Maintenance_Class === 3 && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">Class 3 (High Priority)</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-xs text-slate-600">
            <div>
              <p className="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-0.5">Manufacturer</p>
              <p className="font-bold text-slate-800 text-sm">{detail.Manufacturer}</p>
            </div>
            <div>
              <p className="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-0.5">Model</p>
              <p className="font-bold text-slate-800 text-sm">{detail.Model}</p>
            </div>
            <div>
              <p className="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-0.5">Deployment Country</p>
              <p className="font-bold text-slate-800 text-sm">{detail.Country}</p>
            </div>
            <div>
              <p className="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-0.5">Device Age</p>
              <p className="font-bold text-slate-800 text-sm">{detail.Age} Years</p>
            </div>
            <div>
              <p className="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-0.5">Purchase Date</p>
              <p className="font-bold text-slate-800 text-sm">{detail.Purchase_Date}</p>
            </div>
            <div>
              <p className="font-bold text-slate-400 uppercase text-[9px] tracking-wider mb-0.5">Annual Maintenance Frequency</p>
              <p className="font-bold text-slate-800 text-sm">{detail.Maintenance_Frequency} Inspections</p>
            </div>
          </div>

          {/* Service Cost and downtime highlight metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-6">
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg flex items-center gap-3">
              <DollarSign className="h-5 w-5 text-sky-600 shrink-0" />
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Maintenance Cost</p>
                <p className="text-base font-black text-slate-800">${detail.Maintenance_Cost.toLocaleString(undefined, {minimumFractionDigits: 2})}</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg flex items-center gap-3">
              <Clock className="h-5 w-5 text-sky-600 shrink-0" />
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Downtime</p>
                <p className="text-base font-black text-slate-800">{detail.Downtime.toFixed(1)} Hours</p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-sky-600 shrink-0" />
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Failures Count</p>
                <p className="text-base font-black text-slate-800">{detail.Failure_Event_Count} Failures</p>
              </div>
            </div>
          </div>

          {/* Timeline of maintenance logs */}
          <div className="space-y-4 border-t border-slate-100 pt-6">
            <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-sky-500" />
              Historical Timeline
            </h4>
            <div className="relative border-l-2 border-slate-200 pl-4 ml-2 space-y-6 text-xs">
              {/* Event 1 */}
              <div className="relative">
                <span className="absolute -left-[23px] top-0 h-3 w-3 bg-sky-500 rounded-full border-2 border-white ring-2 ring-sky-100" />
                <p className="font-bold text-slate-700">Classification Outcome</p>
                <p className="text-[10px] text-slate-400">{detail.Purchase_Date} — Active</p>
                <p className="text-slate-500 mt-1 leading-relaxed">
                  Predictive maintenance class set to Class {detail.Maintenance_Class} by model decision bounds based on clinical indicators.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Technical Notes and NLP keywords */}
        <div className="space-y-6">
          {/* Notes Card */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <Wrench className="h-4 w-4 text-sky-500" />
              Technician Notes
            </h4>
            <p className="text-xs text-slate-700 bg-slate-50 leading-relaxed border border-slate-100 rounded-lg p-3 italic">
              "{detail.Maintenance_Report}"
            </p>
          </div>

          {/* NLP keywords */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="h-4 w-4 text-emerald-500 animate-pulse" />
                NLP Issues Detected
              </h4>
              <span className="text-[8px] uppercase tracking-wider font-extrabold text-emerald-600">Experimental NLP Enhancement</span>
            </div>
            
            {detail.detected_issues && detail.detected_issues.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {detail.detected_issues.map((issue, idx) => (
                  <span key={idx} className="px-2.5 py-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg shadow-sm">
                    {issue}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No specific issues flagged from technician logs.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
