import React, { createContext, useContext, useCallback } from 'react';
import { initialClaims } from '../data/claims';
import { initialTools, initialToolMovements, LOCATION_TYPES } from '../data/tools';
import { usePersistentState } from '../hooks/usePersistentState';

const AppContext = createContext(null);

const DEFAULT_PROBLEMS = [
  { value: 'Gente encerrada', priority: 'critical', icon: '🚨' },
  { value: 'Ascensor parado', priority: 'normal', icon: '🛗' },
  { value: 'Ruido en hueco', priority: 'normal', icon: '🔊' },
  { value: 'Puerta trabada', priority: 'normal', icon: '🚪' },
  { value: 'Sin luz en cabina', priority: 'normal', icon: '💡' },
  { value: 'Pulsador', priority: 'normal', icon: '🔘' },
  { value: 'Otros', priority: 'normal', icon: '📋' },
];

export function AppProvider({ children }) {
  const [claims, setClaims] = usePersistentState('claims', initialClaims);
  const [tools, setTools] = usePersistentState('tools', initialTools);
  const [toolMovements, setToolMovements] = usePersistentState('toolMovements', initialToolMovements);
  const [problems, setProblems] = usePersistentState('problems', DEFAULT_PROBLEMS);
  const [inspections, setInspections] = usePersistentState('inspections', []);

  const addClaim = useCallback((claimData) => {
    const newClaim = {
      id: `c${Date.now()}`,
      ...claimData,
      status: 'pending',
      technicianId: null,
      timestamps: { assigned: null, arrived: null, left: null },
      toolIds: claimData.toolIds || [], // Array of tool IDs assigned to this claim
      report: null,
      remito: null,
      createdAt: new Date().toISOString(),
    };
    setClaims(prev => [newClaim, ...prev]);
    return newClaim;
  }, []);

  const updateClaim = useCallback((id, updates) => {
    setClaims(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  }, []);

  const moveTool = useCallback((toolId, toLocationType, toLocationId, user) => {
    const tool = tools.find(t => t.id === toolId);
    if (!tool) return;

    const now = new Date().toISOString();
    const newMovement = {
      id: `tm${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      toolId,
      date: now,
      from: { ...tool.location },
      to: { type: toLocationType, id: toLocationId },
      user: user || 'SISTEMA',
    };

    setTools(prev => prev.map(t => t.id === toolId ? { ...t, location: { type: toLocationType, id: toLocationId, since: now } } : t));
    setToolMovements(m => [newMovement, ...m]);
  }, [tools]);

  const getStaleTools = useCallback(() => {
    const NOW = Date.now();
    const MAX_STAY_MS = 24 * 60 * 60 * 1000; // 24 horas por defecto
    
    return tools.filter(t => {
      if (t.location.type !== LOCATION_TYPES.EDIFICIO) return false;
      if (!t.location.since) return false;
      
      const stayDuration = NOW - new Date(t.location.since).getTime();
      return stayDuration > MAX_STAY_MS;
    });
  }, [tools]);

  const moveClaimInBoard = useCallback((claimId, toTechId, destinationIdx) => {
    const current = claims.find(c => c.id === claimId);
    if (!current) return;

    const isNewAssignment = Boolean(toTechId) && current.technicianId !== toTechId;

    setClaims(prev => {
      const claim = prev.find(c => c.id === claimId);
      if (!claim) return prev;

      const assignmentChanged = Boolean(toTechId) && claim.technicianId !== toTechId;
      const updatedClaim = {
        ...claim,
        technicianId: toTechId,
        status: toTechId ? (assignmentChanged || claim.status === 'pending' ? 'assigned' : claim.status) : 'pending',
        timestamps: {
          ...claim.timestamps,
          assigned: toTechId
            ? (assignmentChanged ? new Date().toISOString() : claim.timestamps.assigned || new Date().toISOString())
            : null,
          arrived: assignmentChanged || !toTechId ? null : claim.timestamps.arrived,
          left: assignmentChanged || !toTechId ? null : claim.timestamps.left,
        },
      };

      const without = prev.filter(c => c.id !== claimId);
      const colPredicate = toTechId === null ? (c) => !c.technicianId || c.status === 'pending' : (c) => c.technicianId === toTechId;
      const colClaims = without.filter(colPredicate);

      let insertIdx;
      if (destinationIdx === 0) {
        insertIdx = without.findIndex(colPredicate);
        if (insertIdx === -1) insertIdx = without.length;
      } else {
        const sibling = colClaims[destinationIdx - 1];
        if (sibling) {
          insertIdx = without.findIndex(c => c.id === sibling.id) + 1;
        } else {
          const lastOfColumnIdx = without.reduce((lastIdx, c, i) => (colPredicate(c) ? i : lastIdx), -1);
          insertIdx = lastOfColumnIdx + 1;
        }
      }

      const newList = [...without];
      newList.splice(insertIdx, 0, updatedClaim);
      return newList;
    });

    if (isNewAssignment && current.toolIds?.length) {
      current.toolIds.forEach(tId => moveTool(tId, LOCATION_TYPES.TECNICO, toTechId, 'ASIGNACION_RECLAMO'));
    }
  }, [claims, moveTool]);

  const releaseClaim = useCallback((claimId) => {
    const current = claims.find(c => c.id === claimId);
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId) return c;
      return {
        ...c,
        technicianId: null,
        status: 'pending',
        timestamps: { ...c.timestamps, assigned: null, arrived: null },
      };
    }));

    if (current?.toolIds?.length) {
      current.toolIds.forEach(tId => {
        const tool = tools.find(t => t.id === tId);
        if (tool && tool.location.type === LOCATION_TYPES.TECNICO && tool.location.id === current.technicianId) {
          moveTool(tId, LOCATION_TYPES.OFICINA, 'oficina', 'LIBERACION_RECLAMO');
        }
      });
    }
  }, [claims, tools, moveTool]);

  const scheduleNextDay = useCallback((claimId) => {
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId) return c;
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      // Set date to midnight for consistency
      tomorrow.setHours(0,0,0,0);
      return {
        ...c,
        status: 'pending',
        technicianId: null,
        scheduledFor: tomorrow.toISOString(),
        timestamps: { ...c.timestamps, assigned: null, arrived: null },
      };
    }));
  }, []);

  const markArrived = useCallback((claimId) => {
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId) return c;
      return {
        ...c,
        status: 'onsite',
        timestamps: { ...c.timestamps, arrived: new Date().toISOString() },
      };
    }));
  }, []);

  const markLeft = useCallback((claimId, reportData) => {
    const current = claims.find(c => c.id === claimId);
    const now = new Date().toISOString();
    const remitoNumber = `R-2024-${String(Math.floor(1000 + Math.random() * 9000))}`;
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId) return c;
      return {
        ...c,
        status: 'done',
        timestamps: { ...c.timestamps, left: now },
        report: reportData,
        remito: {
          id: `r${Date.now()}`,
          number: remitoNumber,
          generatedAt: now,
          billed: false,
          amount: null,
        },
      };
    }));

    if (current?.toolIds?.length) {
      current.toolIds.forEach(tId => {
        const tool = tools.find(t => t.id === tId);
        if (tool && tool.location.type === LOCATION_TYPES.TECNICO && tool.location.id === current.technicianId) {
          moveTool(tId, LOCATION_TYPES.OFICINA, 'oficina', 'CIERRE_SERVICIO');
        }
      });
    }
  }, [claims, tools, moveTool]);

  const markBilled = useCallback((claimId, amount) => {
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId || !c.remito) return c;
      return { ...c, remito: { ...c.remito, billed: true, amount } };
    }));
  }, []);

  const addProblemType = useCallback((newProblem) => {
    setProblems(prev => [...prev, { ...newProblem, priority: newProblem.priority || 'normal' }]);
  }, []);

  /**
   * Calcula los promedios de los últimos X meses
   * Formato de retorno: { [techId]: { [problem]: avgMinutes } }
   */
  const getPerformanceData = useCallback((months = 6) => {
    const data = {};
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - months);

    claims.filter(c => c.status === 'done' && new Date(c.timestamps.left) > cutoff)
      .forEach(c => {
        if (!c.technicianId || !c.timestamps.arrived || !c.timestamps.left) return;
        
        const duration = (new Date(c.timestamps.left) - new Date(c.timestamps.arrived)) / 60000;
        
        if (!data[c.technicianId]) data[c.technicianId] = {};
        if (!data[c.technicianId][c.problem]) {
          data[c.technicianId][c.problem] = { total: 0, count: 0 };
        }
        
        data[c.technicianId][c.problem].total += duration;
        data[c.technicianId][c.problem].count += 1;
      });

    // Convertir acumulados a promedios
    const averages = {};
    Object.keys(data).forEach(techId => {
      averages[techId] = {};
      Object.keys(data[techId]).forEach(prob => {
        averages[techId][prob] = Math.round(data[techId][prob].total / data[techId][prob].count);
      });
    });
    
    return averages;
  }, [claims]);

  /**
   * Obtiene el promedio general por falla para estimaciones
   */
  const getGlobalProblemDuration = useCallback((problemValue) => {
    const data = getPerformanceData();
    let total = 0;
    let count = 0;
    
    Object.values(data).forEach(techProblems => {
      if (techProblems[problemValue]) {
        total += techProblems[problemValue];
        count += 1;
      }
    });
    
    return count > 0 ? Math.round(total / count) : 45; // 45 min default
  }, [getPerformanceData]);

  const addInspection = useCallback((buildingId, data = {}) => {
    const now = new Date();
    const record = {
      id: `insp${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      buildingId,
      date: now.toISOString(),
      engineer: data.engineer || 'Ing. Roberto M.',
      certificate: `CERT-${now.getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
      notes: data.notes || '',
    };
    setInspections(prev => [record, ...prev]);
    return record;
  }, []);

  const getLastInspection = useCallback((buildingId) => {
    return inspections
      .filter(i => i.buildingId === buildingId)
      .sort((a, b) => new Date(b.date) - new Date(a.date))[0] || null;
  }, [inspections]);

  return (
    <AppContext.Provider value={{
      claims,
      addClaim,
      updateClaim,
      markArrived,
      releaseClaim,
      scheduleNextDay,
      markLeft,
      markBilled,
      problems,
      addProblemType,
      getPerformanceData,
      getGlobalProblemDuration,
      inspections,
      addInspection,
      getLastInspection,
      tools,
      toolMovements,
      moveTool,
      getStaleTools,
      moveClaimInBoard
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
