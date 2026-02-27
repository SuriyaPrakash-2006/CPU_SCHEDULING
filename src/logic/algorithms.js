/**
 * CPU Scheduling Algorithms
 */

// Helper to calculate common metrics
export const calculateMetrics = (processes, totalTime, idleTime) => {
  const n = processes.length;
  if (n === 0) return { avgWaitingTime: 0, avgTurnaroundTime: 0, cpuUtilization: 0, totalTime: 0, throughput: 0 };

  const totalWT = processes.reduce((acc, p) => acc + (p.waitingTime || 0), 0);
  const totalTAT = processes.reduce((acc, p) => acc + (p.turnaroundTime || 0), 0);

  return {
    avgWaitingTime: totalWT / n,
    avgTurnaroundTime: totalTAT / n,
    cpuUtilization: totalTime > 0 ? ((totalTime - idleTime) / totalTime) * 100 : 0,
    totalTime,
    throughput: totalTime > 0 ? n / totalTime : 0
  };
};

export const fcfs = (inputProcesses) => {
  let processes = inputProcesses.map(p => ({ ...p })).sort((a, b) => a.arrivalTime - b.arrivalTime);
  let currentTime = 0;
  const ganttChart = [];
  let idleTime = 0;

  processes.forEach(p => {
    if (currentTime < p.arrivalTime) {
      idleTime += p.arrivalTime - currentTime;
      ganttChart.push({ id: 'IDLE', start: currentTime, end: p.arrivalTime });
      currentTime = p.arrivalTime;
    }

    const start = currentTime;
    currentTime += p.burstTime;
    const end = currentTime;

    p.completionTime = end;
    p.turnaroundTime = p.completionTime - p.arrivalTime;
    p.waitingTime = p.turnaroundTime - p.burstTime;

    ganttChart.push({ id: p.id, start, end });
  });

  return {
    processes,
    ganttChart,
    metrics: calculateMetrics(processes, currentTime, idleTime)
  };
};

export const sjf = (inputProcesses) => {
  let processes = inputProcesses.map(p => ({ ...p, completed: false }));
  let currentTime = 0;
  const ganttChart = [];
  let idleTime = 0;
  let completedCount = 0;
  const n = processes.length;

  while (completedCount < n) {
    const availableProcesses = processes.filter(p => !p.completed && p.arrivalTime <= currentTime);

    if (availableProcesses.length === 0) {
      const nextArrival = Math.min(...processes.filter(p => !p.completed).map(p => p.arrivalTime));
      idleTime += nextArrival - currentTime;
      ganttChart.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      currentTime = nextArrival;
      continue;
    }

    const nextProcess = availableProcesses.sort((a, b) => a.burstTime - b.burstTime || a.arrivalTime - b.arrivalTime)[0];

    const start = currentTime;
    currentTime += nextProcess.burstTime;
    const end = currentTime;

    nextProcess.completionTime = end;
    nextProcess.turnaroundTime = nextProcess.completionTime - nextProcess.arrivalTime;
    nextProcess.waitingTime = nextProcess.turnaroundTime - nextProcess.burstTime;
    nextProcess.completed = true;
    completedCount++;

    ganttChart.push({ id: nextProcess.id, start, end });
  }

  return {
    processes,
    ganttChart,
    metrics: calculateMetrics(processes, currentTime, idleTime)
  };
};

export const srtf = (inputProcesses) => {
  let processes = inputProcesses.map(p => ({ ...p, remainingTime: p.burstTime, completed: false }));
  let currentTime = 0;
  const ganttChart = [];
  let idleTime = 0;
  let completedCount = 0;
  const n = processes.length;

  while (completedCount < n) {
    const availableProcesses = processes.filter(p => !p.completed && p.arrivalTime <= currentTime);

    if (availableProcesses.length === 0) {
      const remainingArrivals = processes.filter(p => !p.completed).map(p => p.arrivalTime);
      const nextArrival = Math.min(...remainingArrivals);

      ganttChart.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      idleTime += nextArrival - currentTime;
      currentTime = nextArrival;
      continue;
    }

    const nextProcess = availableProcesses.sort((a, b) =>
      a.remainingTime - b.remainingTime || a.arrivalTime - b.arrivalTime
    )[0];

    const start = currentTime;
    currentTime++;
    const end = currentTime;

    nextProcess.remainingTime--;

    ganttChart.push({ id: nextProcess.id, start, end });

    if (nextProcess.remainingTime === 0) {
      nextProcess.completionTime = currentTime;
      nextProcess.turnaroundTime = nextProcess.completionTime - nextProcess.arrivalTime;
      nextProcess.waitingTime = nextProcess.turnaroundTime - nextProcess.burstTime;
      nextProcess.completed = true;
      completedCount++;
    }
  }

  return {
    processes,
    ganttChart: mergeGantt(ganttChart),
    metrics: calculateMetrics(processes, currentTime, idleTime)
  };
};

export const roundRobin = (inputProcesses, quantum) => {
  let processes = inputProcesses.map(p => ({ ...p, remainingTime: p.burstTime, completed: false }));
  let currentTime = 0;
  const ganttChart = [];
  let idleTime = 0;
  const queue = [];
  let completedCount = 0;
  const n = processes.length;

  // Initial sort by arrival time
  const sortedByArrival = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime || a.id.localeCompare(b.id));
  let nextProcessIndex = 0;

  while (completedCount < n) {
    // Add processes that arrived while current process was running or at start
    while (nextProcessIndex < n && sortedByArrival[nextProcessIndex].arrivalTime <= currentTime) {
      queue.push(sortedByArrival[nextProcessIndex]);
      nextProcessIndex++;
    }

    if (queue.length === 0) {
      if (nextProcessIndex < n) {
        const nextArrival = sortedByArrival[nextProcessIndex].arrivalTime;
        ganttChart.push({ id: 'IDLE', start: currentTime, end: nextArrival });
        idleTime += nextArrival - currentTime;
        currentTime = nextArrival;
        continue;
      } else {
        break;
      }
    }

    const currentProcess = queue.shift();
    const executionTime = Math.min(currentProcess.remainingTime, quantum);

    const start = currentTime;
    currentTime += executionTime;
    const end = currentTime;

    ganttChart.push({ id: currentProcess.id, start, end });
    currentProcess.remainingTime -= executionTime;

    // Add processes that arrived while current process was running
    while (nextProcessIndex < n && sortedByArrival[nextProcessIndex].arrivalTime <= currentTime) {
      queue.push(sortedByArrival[nextProcessIndex]);
      nextProcessIndex++;
    }

    if (currentProcess.remainingTime > 0) {
      queue.push(currentProcess);
    } else {
      currentProcess.completionTime = currentTime;
      currentProcess.turnaroundTime = currentProcess.completionTime - currentProcess.arrivalTime;
      currentProcess.waitingTime = currentProcess.turnaroundTime - currentProcess.burstTime;
      currentProcess.completed = true;
      completedCount++;
    }
  }

  return {
    processes,
    ganttChart: mergeGantt(ganttChart),
    metrics: calculateMetrics(processes, currentTime, idleTime)
  };
};

export const priorityNonPreemptive = (inputProcesses, priorityMode = 'low') => {
  let processes = inputProcesses.map(p => ({ ...p, completed: false }));
  let currentTime = 0;
  const ganttChart = [];
  let idleTime = 0;
  let completedCount = 0;
  const n = processes.length;

  while (completedCount < n) {
    const availableProcesses = processes.filter(p => !p.completed && p.arrivalTime <= currentTime);

    if (availableProcesses.length === 0) {
      const nextArrival = Math.min(...processes.filter(p => !p.completed).map(p => p.arrivalTime));
      ganttChart.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      idleTime += nextArrival - currentTime;
      currentTime = nextArrival;
      continue;
    }

    const nextProcess = availableProcesses.sort((a, b) => {
      const diff = (priorityMode === 'low') ? a.priority - b.priority : b.priority - a.priority;
      return diff || a.arrivalTime - b.arrivalTime || a.id.localeCompare(b.id);
    })[0];

    const start = currentTime;
    currentTime += nextProcess.burstTime;
    const end = currentTime;

    nextProcess.completionTime = end;
    nextProcess.turnaroundTime = nextProcess.completionTime - nextProcess.arrivalTime;
    nextProcess.waitingTime = nextProcess.turnaroundTime - nextProcess.burstTime;
    nextProcess.completed = true;
    completedCount++;

    ganttChart.push({ id: nextProcess.id, start, end });
  }

  return {
    processes,
    ganttChart: mergeGantt(ganttChart),
    metrics: calculateMetrics(processes, currentTime, idleTime)
  };
};

export const priorityPreemptive = (inputProcesses, priorityMode = 'low') => {
  let processes = inputProcesses.map(p => ({ ...p, remainingTime: p.burstTime, completed: false }));
  let currentTime = 0;
  const ganttChart = [];
  let idleTime = 0;
  let completedCount = 0;
  const n = processes.length;

  while (completedCount < n) {
    const availableProcesses = processes.filter(p => !p.completed && p.arrivalTime <= currentTime);

    if (availableProcesses.length === 0) {
      const remainingProcesses = processes.filter(p => !p.completed);
      if (remainingProcesses.length === 0) break;
      const nextArrival = Math.min(...remainingProcesses.map(p => p.arrivalTime));

      ganttChart.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      idleTime += nextArrival - currentTime;
      currentTime = nextArrival;
      continue;
    }

    const nextProcess = availableProcesses.sort((a, b) => {
      const diff = (priorityMode === 'low') ? a.priority - b.priority : b.priority - a.priority;
      return diff || a.arrivalTime - b.arrivalTime || a.id.localeCompare(b.id);
    })[0];

    const start = currentTime;
    currentTime++;
    const end = currentTime;

    nextProcess.remainingTime--;

    ganttChart.push({ id: nextProcess.id, start, end });

    if (nextProcess.remainingTime === 0) {
      nextProcess.completionTime = currentTime;
      nextProcess.turnaroundTime = nextProcess.completionTime - nextProcess.arrivalTime;
      nextProcess.waitingTime = nextProcess.turnaroundTime - nextProcess.burstTime;
      nextProcess.completed = true;
      completedCount++;
    }
  }

  return {
    processes,
    ganttChart: mergeGantt(ganttChart),
    metrics: calculateMetrics(processes, currentTime, idleTime)
  };
};

export const priorityRoundRobin = (inputProcesses, quantum, priorityMode = 'low') => {
  let processes = inputProcesses.map(p => ({
    ...p,
    remainingTime: p.burstTime,
    completed: false,
    lastQueuedTime: p.arrivalTime
  }));
  let currentTime = 0;
  const ganttChart = [];
  let idleTime = 0;
  let completedCount = 0;
  const n = processes.length;

  while (completedCount < n) {
    const availableProcesses = processes.filter(p => !p.completed && p.arrivalTime <= currentTime);

    if (availableProcesses.length === 0) {
      const remainingProcesses = processes.filter(p => !p.completed);
      if (remainingProcesses.length === 0) break;
      const nextArrival = Math.min(...remainingProcesses.map(p => p.arrivalTime));

      ganttChart.push({ id: 'IDLE', start: currentTime, end: nextArrival });
      idleTime += nextArrival - currentTime;
      currentTime = nextArrival;
      continue;
    }

    const highestPriority = availableProcesses.reduce((pri, p) => {
      if (priorityMode === 'low') return p.priority < pri ? p.priority : pri;
      return p.priority > pri ? p.priority : pri;
    }, priorityMode === 'low' ? Infinity : -Infinity);

    let priorityGroup = availableProcesses.filter(p => p.priority === highestPriority);

    // Tie-breaking: Use lastQueuedTime to implement RR. 
    // If lastQueuedTime is equal, use arrivalTime. 
    // To match standard RR (newly arrived before preempted), we use b.arrivalTime - a.arrivalTime for same lastQueuedTime.
    priorityGroup.sort((a, b) => {
      if (a.lastQueuedTime !== b.lastQueuedTime) {
        return a.lastQueuedTime - b.lastQueuedTime;
      }
      return b.arrivalTime - a.arrivalTime || a.id.localeCompare(b.id);
    });

    const nextProcess = priorityGroup[0];
    const execTime = Math.min(nextProcess.remainingTime, quantum);

    // Check for higher priority preemption during quantum
    let actualExecTime = execTime;
    const higherPriorityArrivals = processes.filter(p =>
      !p.completed &&
      p.arrivalTime > currentTime &&
      p.arrivalTime < currentTime + execTime &&
      (priorityMode === 'low' ? p.priority < nextProcess.priority : p.priority > nextProcess.priority)
    );

    if (higherPriorityArrivals.length > 0) {
      const earliestPreemption = Math.min(...higherPriorityArrivals.map(p => p.arrivalTime));
      actualExecTime = earliestPreemption - currentTime;
    }

    ganttChart.push({ id: nextProcess.id, start: currentTime, end: currentTime + actualExecTime });

    currentTime += actualExecTime;
    nextProcess.remainingTime -= actualExecTime;

    if (nextProcess.remainingTime === 0) {
      nextProcess.completed = true;
      nextProcess.completionTime = currentTime;
      nextProcess.turnaroundTime = nextProcess.completionTime - nextProcess.arrivalTime;
      nextProcess.waitingTime = nextProcess.turnaroundTime - nextProcess.burstTime;
      completedCount++;
    } else {
      nextProcess.lastQueuedTime = currentTime;
    }
  }

  return {
    processes,
    ganttChart: mergeGantt(ganttChart),
    metrics: calculateMetrics(processes, currentTime, idleTime)
  };
};

const mergeGantt = (gantt) => {
  if (gantt.length === 0) return [];
  const merged = [];
  for (const block of gantt) {
    if (block.start === block.end) continue;
    if (merged.length > 0 && merged[merged.length - 1].id === block.id && merged[merged.length - 1].end === block.start) {
      merged[merged.length - 1].end = block.end;
    } else {
      merged.push({ ...block });
    }
  }
  return merged;
};
