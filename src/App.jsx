import React, { useState, useMemo, useEffect } from 'react';
import {
  Play,
  Plus,
  Trash2,
  RefreshCcw,
  Cpu,
  Clock,
  ChevronRight,
  Activity,
  BarChart3,
  List,
  Info,
  Settings,
  Zap,
  Layout,
  Sun,
  Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  fcfs, sjf, srtf, roundRobin,
  priorityNonPreemptive, priorityPreemptive, priorityRoundRobin
} from './logic/algorithms';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const App = () => {
  const [processes, setProcesses] = useState([
    { id: 'P1', arrivalTime: 0, burstTime: 5, priority: 2 },
    { id: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
    { id: 'P3', arrivalTime: 2, burstTime: 8, priority: 3 },
  ]);

  const [algorithm, setAlgorithm] = useState('FCFS');
  const [quantum, setQuantum] = useState(2);
  const [priorityMode, setPriorityMode] = useState('low'); // 'low' (1=best) or 'high' (10=best)
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResults, setSimulationResults] = useState(null);
  const [allResults, setAllResults] = useState({});

  const [newProcess, setNewProcess] = useState({
    arrivalTime: '',
    burstTime: '',
    priority: '',
  });

  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const algorithmsList = [
    { id: 'FCFS', name: 'First Come First Serve (FCFS)', type: 'Non-Preemptive' },
    { id: 'SJF', name: 'Shortest Job First (SJF)', type: 'Non-Preemptive' },
    { id: 'RR', name: 'Round Robin (RR)', type: 'Preemptive' },
    { id: 'SRTF', name: 'Shortest Remaining Time First (SRTF)', type: 'Preemptive' },
    { id: 'Priority (P)', name: 'Preemptive Priority', type: 'Preemptive' },
    { id: 'Priority RR', name: 'Priority with Round Robin', type: 'Preemptive' },
  ];

  const handleRunSimulation = () => {
    if (processes.length === 0) return;

    // Run selected algorithm
    let res = null;
    switch (algorithm) {
      case 'FCFS': res = fcfs(processes); break;
      case 'SJF': res = sjf(processes); break;
      case 'SRTF': res = srtf(processes); break;
      case 'RR': res = roundRobin(processes, quantum); break;
      case 'Priority (P)': res = priorityPreemptive(processes, priorityMode); break;
      case 'Priority RR': res = priorityRoundRobin(processes, quantum, priorityMode); break;
      default: res = fcfs(processes);
    }

    setSimulationResults(res);
    setIsSimulating(true);

    // Run all algorithms for comparison
    const results = {
      'FCFS': fcfs(processes),
      'SJF': sjf(processes),
      'SRTF': srtf(processes),
      'RR': roundRobin(processes, quantum),
      'Priority (P)': priorityPreemptive(processes, priorityMode),
      'Priority RR': priorityRoundRobin(processes, quantum, priorityMode),
    };
    setAllResults(results);
  };

  // Reset simulation when inputs change
  useEffect(() => {
    setIsSimulating(false);
    setSimulationResults(null);
  }, [processes, algorithm, quantum, priorityMode]);

  const handleAddProcess = (e) => {
    e.preventDefault();
    if (newProcess.arrivalTime === '' || newProcess.burstTime === '') return;

    const id = `P${processes.length + 1}`;
    setProcesses([...processes, {
      id,
      arrivalTime: parseInt(newProcess.arrivalTime),
      burstTime: parseInt(newProcess.burstTime),
      priority: parseInt(newProcess.priority) || 1
    }]);
    setNewProcess({ arrivalTime: '', burstTime: '', priority: '' });
  };

  const removeProcess = (id) => {
    setProcesses(processes.filter(p => p.id !== id));
  };

  const clearProcesses = () => {
    setProcesses([]);
  };

  const chartData = {
    labels: processes.map(p => p.id),
    datasets: [
      {
        label: 'Waiting Time',
        data: simulationResults ? simulationResults.processes.map(p => p.waitingTime) : [],
        backgroundColor: 'rgba(59, 130, 246, 0.5)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1,
        borderRadius: 6,
      },
      {
        label: 'Turnaround Time',
        data: simulationResults ? simulationResults.processes.map(p => p.turnaroundTime) : [],
        backgroundColor: 'rgba(139, 92, 246, 0.5)',
        borderColor: 'rgba(139, 92, 246, 1)',
        borderWidth: 1,
        borderRadius: 6,
      }
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: theme === 'dark' ? '#94a3b8' : '#64748b',
          font: { family: 'Plus Jakarta Sans', weight: '600' }
        }
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { color: theme === 'dark' ? '#94a3b8' : '#64748b' },
        grid: { color: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)' }
      },
      x: {
        ticks: { color: theme === 'dark' ? '#94a3b8' : '#64748b' },
        grid: { display: false }
      }
    }
  };

  const getProcessColor = (id) => {
    if (id === 'IDLE') return theme === 'dark' ? '#1e293b' : '#e2e8f0';
    const num = parseInt(id.replace('P', '')) || 0;
    const colors = [
      '#3b82f6', // blue
      '#8b5cf6', // purple
      '#06b6d4', // cyan
      '#10b981', // green
      '#f59e0b', // amber
      '#ef4444', // red
      '#ec4899', // pink
      '#6366f1', // indigo
    ];
    return colors[num % colors.length];
  };

  return (
    <div className="app-container">
      <header style={{ marginBottom: '3rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h1 style={{ fontSize: '2.8rem', fontWeight: 800 }}>
            CPU <span className="gradient-text">Simulation</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem', fontWeight: 500 }}>
            Optimized Scheduling Visualization & Real-time Metrics.
          </p>
        </motion.div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button
            onClick={toggleTheme}
            className="glass-card"
            style={{
              padding: '0.6rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '12px',
              color: 'var(--text-main)'
            }}
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <div className="glass-card" style={{ padding: '0.6rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', borderRadius: '16px' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 10px #10b981' }}></div>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#10b981' }}>SYSTEM ONLINE</span>
          </div>
        </div>
      </header>

      <div className="dashboard-grid">
        {/* Sidebar Controls */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.2rem' }}>
              <Settings size={22} className="gradient-text" /> Algorithms
            </h3>

            <div className="algo-grid">
              <div className="algo-category-label">Non-Preemptive</div>
              <div className="algo-options-container">
                {algorithmsList.filter(a => a.type === 'Non-Preemptive').map(algo => (
                  <button
                    key={algo.id}
                    className={`algo-btn ${algorithm === algo.id ? 'active' : ''}`}
                    onClick={() => setAlgorithm(algo.id)}
                  >
                    <div className="algo-btn-icon">
                      {algo.id === 'FCFS' && <List size={16} />}
                      {algo.id === 'SJF' && <Clock size={16} />}
                      {algo.id === 'Priority (NP)' && <Activity size={16} />}
                    </div>
                    <span>{algo.id}</span>
                    <div className="algo-tooltip">{algo.name}</div>
                  </button>
                ))}
              </div>

              <div className="algo-category-label" style={{ marginTop: '0.5rem' }}>Preemptive</div>
              <div className="algo-options-container">
                {algorithmsList.filter(a => a.type === 'Preemptive').map(algo => (
                  <button
                    key={algo.id}
                    className={`algo-btn ${algorithm === algo.id ? 'active' : ''}`}
                    onClick={() => setAlgorithm(algo.id)}
                  >
                    <div className="algo-btn-icon">
                      {algo.id === 'RR' && <RefreshCcw size={16} />}
                      {algo.id === 'SRTF' && <Zap size={16} />}
                      {algo.id === 'Priority (P)' && <Activity size={16} />}
                      {algo.id === 'Priority RR' && <Cpu size={16} />}
                    </div>
                    <span>{algo.id}</span>
                    <div className="algo-tooltip">{algo.name}</div>
                  </button>
                ))}
              </div>
            </div>

            {(algorithm === 'RR' || algorithm === 'Priority RR') && (
              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--glass-border)' }}>
                <label style={{ display: 'block', marginBottom: '0.75rem', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)' }}>TIME QUANTUM</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <input
                    type="number"
                    min="1"
                    value={quantum}
                    onChange={(e) => setQuantum(parseInt(e.target.value) || 1)}
                    style={{ flex: 1 }}
                  />
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>ms</div>
                </div>
              </div>
            )}

            {(algorithm.includes('Priority')) && (
              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--glass-border)' }}>
                <label style={{ display: 'block', marginBottom: '0.75rem', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)' }}>PRIORITY LOGIC</label>
                <select
                  value={priorityMode}
                  onChange={(e) => setPriorityMode(e.target.value)}
                >
                  <option value="low">Smaller # = Higher Priority</option>
                  <option value="high">Bigger # = Higher Priority</option>
                </select>
              </div>
            )}

            <button
              onClick={handleRunSimulation}
              className="btn-primary"
              style={{ width: '100%', marginTop: '2rem', padding: '1rem' }}
              disabled={processes.length === 0}
            >
              <Play size={20} fill="currentColor" /> Run Simulation
            </button>
          </div>

          <div className="glass-card">
            <h4 style={{ marginBottom: '1.25rem', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Plus size={18} className="gradient-text" /> Add Process
            </h4>
            <form onSubmit={handleAddProcess} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>ARRIVAL</label>
                  <input
                    placeholder="0"
                    type="number"
                    min="0"
                    value={newProcess.arrivalTime}
                    onChange={(e) => setNewProcess({ ...newProcess, arrivalTime: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>BURST</label>
                  <input
                    placeholder="1"
                    type="number"
                    min="1"
                    value={newProcess.burstTime}
                    onChange={(e) => setNewProcess({ ...newProcess, burstTime: e.target.value })}
                  />
                </div>
              </div>

              {algorithmsList.find(a => a.id === algorithm)?.type === 'Preemptive' && (
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>PRIORITY</label>
                  <input
                    placeholder="1"
                    type="number"
                    value={newProcess.priority}
                    onChange={(e) => setNewProcess({ ...newProcess, priority: e.target.value })}
                  />
                </div>
              )}

              <button type="submit" className="btn-ghost" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 700 }}>
                <Plus size={18} /> Add to List
              </button>
            </form>
          </div>
        </aside>

        {/* Main Content */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {/* Metrics */}
          {simulationResults && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="metrics-grid"
            >
              <div className="glass-card metric-card">
                <div className="metric-label">Avg Waiting Time</div>
                <div className="metric-value">{simulationResults.metrics.avgWaitingTime.toFixed(2)}ms</div>
              </div>
              <div className="glass-card metric-card">
                <div className="metric-label">Avg Turnaround</div>
                <div className="metric-value">{simulationResults.metrics.avgTurnaroundTime.toFixed(2)}ms</div>
              </div>
              <div className="glass-card metric-card">
                <div className="metric-label">CPU Utilization</div>
                <div className="metric-value">{simulationResults.metrics.cpuUtilization.toFixed(1)}%</div>
              </div>
              <div className="glass-card metric-card">
                <div className="metric-label">Throughput</div>
                <div className="metric-value">{simulationResults.metrics.throughput.toFixed(2)} p/ms</div>
              </div>
            </motion.div>
          )}

          {/* Process Table */}
          <div className="glass-card" style={{ padding: '0' }}>
            <div style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.2rem' }}>
                <Layout size={22} className="gradient-text" /> Process Table
              </h3>
              <div style={{ display: 'flex', gap: '1rem' }}>
                {simulationResults && (
                  <span className="badge badge-primary">{algorithm}</span>
                )}
                <button onClick={clearProcesses} style={{ background: 'transparent', color: '#f87171', fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <RefreshCcw size={14} /> Reset
                </button>
              </div>
            </div>

            <div className="process-table-container" style={{ border: 'none' }}>
              <table>
                <thead>
                  <tr>
                    <th>Process</th>
                    <th>Arrival</th>
                    <th>Burst</th>
                    {algorithmsList.find(a => a.id === algorithm)?.type === 'Preemptive' && <th>Priority</th>}
                    {simulationResults && (
                      <>
                        <th>Exit</th>
                        <th>TAT</th>
                        <th>WT</th>
                      </>
                    )}
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {(simulationResults ? simulationResults.processes : processes).map((p) => (
                      <motion.tr
                        key={p.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        transition={{ duration: 0.2 }}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ width: 14, height: 14, borderRadius: '4px', background: getProcessColor(p.id), boxShadow: `0 0 10px ${getProcessColor(p.id)}44` }}></div>
                            <span style={{ fontWeight: 700 }}>{p.id}</span>
                          </div>
                        </td>
                        <td style={{ fontWeight: 500 }}>{p.arrivalTime}</td>
                        <td style={{ fontWeight: 500 }}>{p.burstTime}</td>
                        {algorithmsList.find(a => a.id === algorithm)?.type === 'Preemptive' && (
                          <td>
                            <span style={{ padding: '0.2rem 0.6rem', background: 'var(--border)', borderRadius: '6px', fontSize: '0.85rem' }}>{p.priority}</span>
                          </td>
                        )}
                        {simulationResults && (
                          <>
                            <td style={{ fontWeight: 600, color: 'var(--primary-light)' }}>{p.completionTime}</td>
                            <td style={{ fontWeight: 600 }}>{p.turnaroundTime}</td>
                            <td style={{ fontWeight: 600 }}>{p.waitingTime}</td>
                          </>
                        )}
                        <td style={{ textAlign: 'right' }}>
                          <button onClick={() => removeProcess(p.id)} className="btn-danger" style={{ padding: '0.4rem' }}>
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
              {processes.length === 0 && (
                <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
                  <Info size={48} style={{ marginBottom: '1rem', opacity: 0.2 }} />
                  <p style={{ fontWeight: 500 }}>No processes added yet. Configure your simulation to get started.</p>
                </div>
              )}
            </div>
          </div>

          {/* Gantt Chart */}
          {simulationResults && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card"
            >
              <h3 style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.2rem' }}>
                <Zap size={22} className="gradient-text" /> Visual Timeline
              </h3>
              <div className="gantt-wrapper">
                <div className="gantt-chart">
                  {simulationResults.ganttChart.map((block, index) => {
                    const duration = block.end - block.start;
                    const totalTime = simulationResults.metrics.totalTime;
                    const width = (duration / totalTime) * 100 + '%';

                    return (
                      <div
                        key={index}
                        className="gantt-block"
                        style={{
                          width,
                          background: getProcessColor(block.id),
                          borderLeft: index === 0 ? 'none' : '1px solid var(--border)',
                          color: (block.id === 'IDLE' && theme === 'light') ? 'var(--text-muted)' : 'white'
                        }}
                      >
                        {duration >= 1 && (
                          <span style={{ transform: 'translateY(-2px)' }}>{block.id}</span>
                        )}
                        <span className="time-label">{block.start}</span>
                        {index === simulationResults.ganttChart.length - 1 && (
                          <span className="time-label-end">{block.end}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1.25rem', flexWrap: 'wrap', borderTop: '1px solid var(--glass-border)', paddingTop: '1.5rem' }}>
                {processes.map(p => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: 600 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '3px', background: getProcessColor(p.id) }}></div>
                    <span>{p.id}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', fontWeight: 600 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '3px', background: 'var(--bg-dark)', border: '1px solid var(--border)' }}></div>
                  <span>IDLE</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* Analytics Chart */}
          {simulationResults && (
            <div className="analytics-grid">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="glass-card"
              >
                <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.2rem' }}>
                  <BarChart3 size={22} className="gradient-text" /> Performance Analytics
                </h3>
                <div style={{ height: '320px' }}>
                  <Bar data={chartData} options={chartOptions} />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="glass-card"
              >
                <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.2rem' }}>
                  <Activity size={22} className="gradient-text" /> Algorithm Comparison
                </h3>
                <div className="process-table-container" style={{ maxHeight: '320px', overflowY: 'auto' }}>
                  <table className="comparison-table">
                    <thead>
                      <tr>
                        <th>Algorithm</th>
                        <th>Avg WT</th>
                        <th>Avg TAT</th>
                        <th>CPU %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.keys(allResults).map(key => (
                        <tr key={key} className={algorithm === key ? 'highlight-row' : ''} onClick={() => setAlgorithm(key)} style={{ cursor: 'pointer' }}>
                          <td style={{ fontWeight: 700 }}>{key}</td>
                          <td>{allResults[key].metrics.avgWaitingTime.toFixed(2)}</td>
                          <td>{allResults[key].metrics.avgTurnaroundTime.toFixed(2)}</td>
                          <td>{allResults[key].metrics.cpuUtilization.toFixed(0)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            </div>
          )}
        </main>
      </div>

      <footer style={{ marginTop: '5rem', textAlign: 'center', padding: '3rem', borderTop: '1px solid var(--glass-border)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        <p style={{ opacity: 0.6, fontWeight: 500 }}>Advanced CPU Scheduling Simulator v2.0 • Pro Edition</p>
      </footer>
    </div>
  );
};

export default App;
