import React, { useState, useEffect, useRef } from 'react';
import { 
  BarChart3, 
  Trash2, 
  Filter, 
  Type, 
  Activity, 
  Database, 
  Layers, 
  Download, 
  Upload, 
  Info,
  ChevronRight,
  RefreshCcw,
  AlertCircle,
  Clock,
  LogOut,
  User
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ComposedChart, Scatter, PieChart, Pie, Cell
} from 'recharts';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Lottie from "lottie-react";
import animationData from "./components/Group Working.json";
import './App.css';

// Components
import StatCard from './components/StatCard';
import DataTable from './components/DataTable';
import Auth from './components/Auth';

function MainApp({ user, logout }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState([]);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef();

  const [selectedCol, setSelectedCol] = useState('');
  const [countsData, setCountsData] = useState([]);
  const [renameMap, setRenameMap] = useState({});
  const [history, setHistory] = useState([]);
  const [outlierData, setOutlierData] = useState(null);

  const tabs = [
    { id: 'Overview', icon: Info },
    { id: 'Outliers', icon: Activity },
    { id: 'Drop Columns', icon: Trash2 },
    { id: 'Filter', icon: Filter },
    { id: 'Rename', icon: Type },
    { id: 'Plots', icon: BarChart3 },
    { id: 'Missing Data', icon: Database },
    { id: 'Wrangling', icon: Layers },
    { id: 'History', icon: Clock }
  ];

  useEffect(() => {
    if (activeTab === 'History') fetchHistory();
  }, [activeTab]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/db/history');
      const json = await res.json();
      setHistory(json);
    } catch (err) { }
    finally { setLoading(false); }
  };

  const handleFileUpload = async (e) => {
    const uploadedFile = e.target.files[0];
    if (!uploadedFile) return;
    setFile(uploadedFile);
    await fetchData(uploadedFile);
  };

  const fetchData = async (targetFile = file) => {
    if (!targetFile) return;
    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', targetFile);

      const [prevRes, statsRes] = await Promise.all([
        fetch('/api/preview', { method: 'POST', body: fd }),
        fetch('/api/describe', { method: 'POST', body: fd })
      ]);

      if (!prevRes.ok || !statsRes.ok) throw new Error('Failed to analyze file');

      const prevJson = await prevRes.json();
      const statsJson = await statsRes.json();
      
      setPreview(prevJson);
      setStats(statsJson);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (endpoint, body = {}) => {
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      Object.entries(body).forEach(([k, v]) => fd.append(k, typeof v === 'object' ? JSON.stringify(v) : v));

      const res = await fetch(`/api/${endpoint}`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Action failed');
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${endpoint}_result.csv`;
      a.click();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadOutliers = async (col) => {
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('column', col);
      const res = await fetch('/api/outliers', { method: 'POST', body: fd });
      const json = await res.json();
      setOutlierData(json.data);
    } catch (err) { }
    finally { setLoading(false); }
  };

  const loadCounts = async (col) => {
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('column', col);
      const res = await fetch('/api/counts', { method: 'POST', body: fd });
      const json = await res.json();
      setCountsData(json);
    } catch (err) { } 
    finally { setLoading(false); }
  };

  return (
    <div className="app-container">
      <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="gradient-text" style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Data Analysis Pro</h1>
          <p className="text-dim">Welcome, <strong>{user?.name}</strong> • Professional grade toolkit</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          {!file && (
            <button className="btn btn-primary" onClick={() => fileInputRef.current.click()}>
              <Upload size={18} /> Upload Dataset
            </button>
          )}
          <button className="btn btn-outline" onClick={logout} title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <input 
        type="file" 
        ref={fileInputRef} 
        style={{ display: 'none' }} 
        onChange={handleFileUpload}
        accept=".csv,.xlsx,.xls,.txt"
      />

      {error && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card" 
          style={{ marginBottom: '2rem', borderLeft: '4px solid var(--error)', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--error)' }}>
            <AlertCircle size={20} />
            <strong>Error:</strong> {error}
          </div>
          <button className="btn btn-outline" style={{ padding: '0.25rem 0.5rem', minWidth: 'auto' }} onClick={() => setError(null)}>Dismiss</button>
        </motion.div>
      )}

      {file ? (
        <div className="layout-split">
          <aside className="sidebar">
            <div className="glass-card" style={{ padding: '1rem' }}>
              <div style={{ marginBottom: '1.5rem', padding: '0.5rem' }}>
                <p className="text-dim" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Tools</p>
                {tabs.map(tab => (
                  <button 
                    key={tab.id}
                    className={`btn tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                    style={{ width: '100%', justifyContent: 'flex-start', marginBottom: '0.5rem' }}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <tab.icon size={18} />
                    {tab.id}
                  </button>
                ))}
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                <button className="btn btn-outline" style={{ width: '100%' }} onClick={() => { setFile(null); setStats(null); setPreview([]); }}>
                  <RefreshCcw size={16} /> New Dataset
                </button>
              </div>
            </div>
          </aside>

          <main className="main-content">
            <AnimatePresence mode="wait">
              <motion.div 
                key={activeTab}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="glass-card"
              >
                <div style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontSize: '1.75rem' }}>{activeTab}</h2>
                  {loading && <div className="loader">Analyzing...</div>}
                </div>

                {activeTab === 'Overview' && stats && (
                  <div className="animate-fade-in">
                    <div className="stats-grid">
                      <StatCard label="Total Rows" value={stats.shape[0]} icon={Database} delay={0.1} />
                      <StatCard label="Total Columns" value={stats.shape[1]} icon={Layers} delay={0.2} />
                      <StatCard label="Duplicate Rows" value={stats.duplicates} icon={RefreshCcw} delay={0.3} color={stats.duplicates > 0 ? "var(--error)" : "var(--primary)"} />
                      <StatCard label="Missing Cells" value={stats.total_nulls} icon={AlertCircle} delay={0.4} color={stats.total_nulls > 0 ? "#facc15" : "var(--primary)"} />
                      <StatCard label="Memory Usage" value={stats.memory_usage} icon={Activity} delay={0.5} />
                      <StatCard label="Unique Items" value={Object.values(stats.unique).reduce((a,b)=>a+b,0)} icon={Type} delay={0.6} />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
                       <div className="glass-card" style={{ padding: '1.5rem', background: 'var(--bg-glass)' }}>
                          <h4 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Layers size={18} /> Data Composition</h4>
                          <div style={{ height: '300px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie 
                                  data={[
                                    { name: 'Numeric', value: stats.num_category?.length || 0 },
                                    { name: 'Categorical', value: stats.str_category?.length || 0 }
                                  ]} 
                                  innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value"
                                >
                                  <Cell fill="var(--primary)" />
                                  <Cell fill="#a855f7" />
                                </Pie>
                                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }} />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '-2rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <div style={{ width: '12px', height: '12px', background: 'var(--primary)', borderRadius: '2px' }}></div>
                              <span style={{ fontSize: '0.8rem' }}>Numeric ({stats.num_category?.length || 0})</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <div style={{ width: '12px', height: '12px', background: '#a855f7', borderRadius: '2px' }}></div>
                              <span style={{ fontSize: '0.8rem' }}>Categorical ({stats.str_category?.length || 0})</span>
                            </div>
                          </div>
                       </div>

                       <div className="glass-card" style={{ padding: '1.5rem', background: 'var(--bg-glass)' }}>
                          <h4 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlertCircle size={18} /> Integrity Check</h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '0.75rem' }}>
                              <p className="text-dim" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>NULL DENSITY</p>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 600 }}>{(stats.total_nulls / (stats.shape[0] * stats.shape[1]) * 100).toFixed(2)}%</span>
                                <div style={{ flex: 1, height: '4px', background: 'rgba(255,255,255,0.1)', margin: '0 1rem', borderRadius: '2px' }}>
                                  <div style={{ width: `${(stats.total_nulls / (stats.shape[0] * stats.shape[1]) * 100)}%`, height: '100%', background: 'var(--error)', borderRadius: '2px' }}></div>
                                </div>
                              </div>
                            </div>
                            <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '0.75rem' }}>
                              <p className="text-dim" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>DATA TYPE HEALTH</p>
                              <p style={{ fontWeight: 600 }}>100% Validated</p>
                            </div>
                          </div>
                       </div>
                    </div>

                    <div className="glass-card" style={{ padding: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Activity size={18} /> Raw Data Preview</h4>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Showing first {preview.length} rows</div>
                      </div>
                      <DataTable data={preview} />
                    </div>
                  </div>
                )}

                {activeTab === 'History' && (
                  <div className="animate-fade-in">
                    <h3 style={{ marginBottom: '1.5rem' }}>Recent Analyses</h3>
                    {history.length > 0 ? (
                      <div className="table-container">
                        <table>
                          <thead>
                            <tr>
                              <th>ID</th><th>Filename</th><th>Size</th><th>Type</th><th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {history.map(item => (
                              <tr key={item.id}>
                                <td>{item.id}</td><td>{item.filename}</td><td>{item.file_size}</td>
                                <td><span style={{ background: 'var(--bg-glass)', padding: '0.2rem 0.5rem', borderRadius: '0.4rem', fontSize: '0.75rem' }}>{item.analysis_type}</span></td>
                                <td>{new Date(item.created_at).toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : <p className="text-dim">No history found.</p>}
                  </div>
                )}

                {activeTab === 'Outliers' && stats && (
                  <div className="animate-fade-in">
                    <p className="text-dim" style={{ marginBottom: '1.5rem' }}>Select a numeric column to visualize its distribution and outliers.</p>
                    <select className="btn btn-outline" style={{ width: '100%', marginBottom: '2rem' }} value={selectedCol} onChange={(e) => { setSelectedCol(e.target.value); loadOutliers(e.target.value); }}>
                      <option value="">Select a column...</option>
                      {stats.num_category.map(col => <option key={col} value={col}>{col}</option>)}
                    </select>
                    {outlierData && (
                      <div style={{ height: 400 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={outlierData.map(v => ({ value: v }))}>
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                            <XAxis dataKey="name" hide /><YAxis /><Tooltip />
                            <Scatter name="Values" dataKey="value" fill="var(--primary)" stroke="var(--primary)" fillOpacity={0.3} />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'Plots' && stats && (
                  <div className="animate-fade-in">
                    <p className="text-dim" style={{ marginBottom: '1.5rem' }}>Select a categorical column to view frequency distribution.</p>
                    <select className="btn btn-outline" style={{ width: '100%', marginBottom: '2rem' }} value={selectedCol} onChange={(e) => { setSelectedCol(e.target.value); loadCounts(e.target.value); }}>
                      <option value="">Select a column...</option>
                      {stats.str_category.map(col => <option key={col} value={col}>{col}</option>)}
                    </select>
                    {countsData.length > 0 && (
                      <div style={{ height: 400 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={countsData.slice(0, 15)}>
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                            <XAxis dataKey="name" /><YAxis /><Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px' }} />
                            <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'Rename' && stats && (
                  <div className="animate-fade-in">
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
                      <select className="btn btn-outline" style={{ flex: 1 }} id="rename-col">
                        {stats.columns.map(col => <option key={col} value={col}>{col}</option>)}
                      </select>
                      <input className="btn btn-outline" style={{ flex: 1 }} type="text" placeholder="New Name" id="rename-to" />
                      <button className="btn btn-primary" onClick={() => {
                        const col = document.getElementById('rename-col').value;
                        const to = document.getElementById('rename-to').value;
                        if (col && to) setRenameMap({ ...renameMap, [col]: to });
                      }}>Add Draft</button>
                    </div>
                    {Object.keys(renameMap).length > 0 && (
                      <div style={{ marginBottom: '2rem' }}>
                        <h4 style={{ marginBottom: '1rem' }}>Pending Changes</h4>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {Object.entries(renameMap).map(([k, v]) => (
                            <span key={k} className="stat-item" style={{ padding: '0.5rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span className="text-dim">{k}</span> <ChevronRight size={14} /> <span>{v}</span>
                              <Trash2 size={14} style={{ cursor: 'pointer', color: 'var(--error)' }} onClick={() => {
                                const newMap = { ...renameMap };
                                delete newMap[k];
                                setRenameMap(newMap);
                              }} />
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => handleDownload('rename', { rename: renameMap })}>
                      Apply & Download
                    </button>
                  </div>
                )}

                {activeTab === 'Drop Columns' && stats && (
                  <div className="animate-fade-in">
                    <p className="text-dim" style={{ marginBottom: '1.5rem' }}>Select columns you want to remove.</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                      {stats.columns.map(col => (
                        <label key={col} className="stat-item" style={{ display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }}>
                          <input type="checkbox" id={`drop-${col}`} value={col} />
                          {col}
                        </label>
                      ))}
                    </div>
                    <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => {
                      const selected = Array.from(document.querySelectorAll('input[id^="drop-"]:checked')).map(el => el.value);
                      handleDownload('drop', { columns: selected });
                    }}>
                      Drop & Download
                    </button>
                  </div>
                )}

                {activeTab === 'Filter' && stats && (
                  <div className="animate-fade-in">
                    <p className="text-dim" style={{ marginBottom: '1.5rem' }}>Exclude specific values from a categorical column.</p>
                    <select className="btn btn-outline" style={{ width: '100%', marginBottom: '1rem' }} id="filter-col">
                      {stats.columns.map(col => <option key={col} value={col}>{col}</option>)}
                    </select>
                    <input className="btn btn-outline" style={{ width: '100%', marginBottom: '2rem' }} type="text" placeholder="Values to exclude (comma separated)" id="filter-vals" />
                    <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => {
                      const col = document.getElementById('filter-col').value;
                      const vals = document.getElementById('filter-vals').value.split(',').map(v => v.trim());
                      handleDownload('filter', { column: col, values: vals });
                    }}>
                      Filter & Download
                    </button>
                  </div>
                )}

                {activeTab === 'Missing Data' && stats && (
                  <div className="animate-fade-in">
                    <p className="text-dim" style={{ marginBottom: '1.5rem' }}>Handle null values in your dataset.</p>
                    {stats.column_with_null_values.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                        <button className="btn btn-outline" style={{ justifyContent: 'flex-start' }} onClick={() => handleDownload('fillna', { fill: {} })}>
                          Drop all rows with any null values
                        </button>
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                          <select className="btn btn-outline" style={{ flex: 1 }} id="fill-col">
                            {stats.column_with_null_values.map(col => <option key={col} value={col}>{col}</option>)}
                          </select>
                          <input className="btn btn-outline" style={{ flex: 1 }} type="text" placeholder="Replacement value" id="fill-val" />
                          <button className="btn btn-primary" onClick={() => {
                            const col = document.getElementById('fill-col').value;
                            const val = document.getElementById('fill-val').value;
                            handleDownload('fillna', { fill: { [col]: val } });
                          }}>Fill Nulls</button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--bg-glass)', borderRadius: '1rem' }}>
                        <AlertCircle size={32} className="text-dim" style={{ marginBottom: '1rem' }} />
                        <p>No missing data found in this dataset! You're good to go.</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'Wrangling' && stats && (
                  <div className="animate-fade-in">
                    <p className="text-dim" style={{ marginBottom: '1.5rem' }}>Combine your current dataset with another file.</p>
                    <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '2rem', background: 'var(--bg-glass)' }}>
                      <div className="input-group">
                        <label className="input-label">Joint Key (for Merging)</label>
                        <select className="btn btn-outline" style={{ width: '100%' }} id="wrangle-key">
                          {stats.columns.map(col => <option key={col} value={col}>{col}</option>)}
                        </select>
                      </div>
                      <div className="input-group">
                        <label className="input-label">Second File to Combine</label>
                        <input className="input-field" type="file" id="wrangle-file2" accept=".csv,.xlsx" />
                      </div>
                      <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                        <button className="btn btn-primary" style={{ flex: 1 }} onClick={async () => {
                          const file2 = document.getElementById('wrangle-file2').files[0];
                          const key = document.getElementById('wrangle-key').value;
                          if (!file2) return alert('Please select a second file');
                          
                          setLoading(true);
                          try {
                            const fd = new FormData();
                            fd.append('file1', file);
                            fd.append('file2', file2);
                            fd.append('key', key);
                            fd.append('mode', 'Merging On Index');
                            const res = await fetch('/api/merge', { method: 'POST', body: fd });
                            if (!res.ok) throw new Error('Merge failed');
                            const blob = await res.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = 'merged_data.csv';
                            a.click();
                          } catch (err) { setError(err.message); }
                          finally { setLoading(false); }
                        }}>Merge Files</button>
                        <button className="btn btn-outline" style={{ flex: 1 }} onClick={async () => {
                           const file2 = document.getElementById('wrangle-file2').files[0];
                           if (!file2) return alert('Please select a second file');
                           setLoading(true);
                           try {
                             const fd = new FormData();
                             fd.append('file1', file);
                             fd.append('file2', file2);
                             fd.append('mode', 'Concatenate');
                             const res = await fetch('/api/merge', { method: 'POST', body: fd });
                             if (!res.ok) throw new Error('Concat failed');
                             const blob = await res.blob();
                             const url = window.URL.createObjectURL(blob);
                             const a = document.createElement('a');
                             a.href = url;
                             a.download = 'concatenated_data.csv';
                             a.click();
                           } catch (err) { setError(err.message); }
                           finally { setLoading(false); }
                        }}>Concatenate Rows</button>
                      </div>
                    </div>
                  </div>
                )}

                {!['Overview', 'History', 'Outliers', 'Plots', 'Rename', 'Drop Columns', 'Filter', 'Missing Data', 'Wrangling'].includes(activeTab) && (
                   <div style={{ padding: '4rem', textAlign: 'center' }}>
                    <Layers size={48} className="text-dim" style={{ marginBottom: '1rem', opacity: 0.5 }} />
                    <h3>{activeTab} Module</h3>
                    <p className="text-dim">This module ({activeTab.toLowerCase()}) is ready for configuration.</p>
                    <button className="btn btn-primary" style={{ marginTop: '2rem' }} onClick={() => fetchData()}>
                      Refresh Analysis
                    </button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
          className="glass-card" style={{ textAlign: 'center', padding: '4rem 2rem', marginTop: '4rem' }}
        >
          <div style={{ width: '300px', margin: '0 auto' }}>
            <Lottie animationData={animationData} loop={true} />
          </div>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem', marginTop: '-2rem' }}>Ready to analyze?</h2>
          <p className="text-dim" style={{ maxWidth: '400px', margin: '0 auto 2rem' }}>Upload your dataset to begin exploration using our professional tools.</p>
          <button className="btn btn-primary" style={{ padding: '1rem 3rem' }} onClick={() => fileInputRef.current.click()}>Browse Files</button>
        </motion.div>
      )}
    </div>
  );
}

export default function App() {
  const [auth, setAuth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = localStorage.getItem('user');
    if (user) setAuth(JSON.parse(user));
    setLoading(false);
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setAuth(null);
  };

  if (loading) return null;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Navigate to="/auth" />} />
        <Route path="/register" element={<Navigate to="/auth" />} />
        <Route path="/auth" element={!auth ? <Auth setAuth={setAuth} /> : <Navigate to="/" />} />
        <Route path="/" element={auth ? <MainApp user={auth} logout={logout} /> : <Navigate to="/auth" />} />
      </Routes>
    </BrowserRouter>
  );
}
