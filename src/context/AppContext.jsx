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
    setTools(prev => {
      const tool = prev.find(t => t.id === toolId);
      if (!tool) return prev;
      
      const newMovement = {
        id: `tm${Date.now()}`,
        toolId,
        date: new Date().toISOString(),
        from: { ...tool.location },
        to: { type: toLocationType, id: toLocationId },
        user: user || 'SISTEMA',
      };
      setToolMovements(m => [newMovement, ...m]);

      return prev.map(t => t.id === toolId ? { ...t, location: { type: toLocationType, id: toLocationId, since: new Date().toISOString() } } : t);
    });
  }, []);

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
    setClaims(prev => {
      // Find the claim to move
      const claim = prev.find(c => c.id === claimId);
      if (!claim) return prev;

      // Determine if assignment changes
      const isNewAssignment = toTechId && claim.technicianId !== toTechId;
      const updatedClaim = {
        ...claim,
        technicianId: toTechId,
        status: toTechId ? (isNewAssignment || claim.status === 'pending' ? 'assigned' : claim.status) : 'pending',
        timestamps: {
          ...claim.timestamps,
          assigned: toTechId
            ? (isNewAssignment ? new Date().toISOString() : claim.timestamps.assigned || new Date().toISOString())
            : null,
          arrived: isNewAssignment || !toTechId ? null : claim.timestamps.arrived,
          left: isNewAssignment || !toTechId ? null : claim.timestamps.left,
        },
      };

      // Remove claim from list
      const without = prev.filter(c => c.id !== claimId);

      // Predicate for destination column
      const colPredicate = toTechId === null ? (c) => !c.technicianId || c.status === 'pending' : (c) => c.technicianId === toTechId;

      // Gather claims that belong to the destination column in their current order
      const colClaims = without.filter(colPredicate);

      // Determine global insertion index
      let insertIdx;
      if (destinationIdx === 0) {
        // Insert at the start of the column group
        insertIdx = without.findIndex(colPredicate);
        if (insertIdx === -1) insertIdx = without.length;
      } else {
        const sibling = colClaims[destinationIdx - 1];
        if (sibling) {
          insertIdx = without.findIndex(c => c.id === sibling.id) + 1;
        } else {
          // If column has fewer items than the index, append to end of column group
          const lastOfColumnIdx = without.reduce((lastIdx, c, i) => (colPredicate(c) ? i : lastIdx), -1);
          insertIdx = lastOfColumnIdx + 1;
        }
      }

      // Insert the updated claim at calculated position
      const newList = [...without];
      newList.splice(insertIdx, 0, updatedClaim);
      return newList;
    });
  }, []);

  const assignClaim = useCallback((claimId, technicianId) => {
    let affectedToolIds = [];
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId) return c;
      
      affectedToolIds = c.toolIds || [];
      const isNewAssignment = technicianId && c.technicianId !== technicianId;
      
      return {
        ...c,
        technicianId,
        status: technicianId 
          ? (isNewAssignment || c.status === 'pending' ? 'assigned' : c.status) 
          : 'pending',
        report: isNewAssignment || !technicianId ? null : c.report,
        remito: isNewAssignment || !technicianId ? null : c.remito,
        timestamps: {
          ...c.timestamps,
          assigned: technicianId 
            ? (isNewAssignment ? new Date().toISOString() : c.timestamps.assigned || new Date().toISOString()) 
            : null,
          arrived: isNewAssignment || !technicianId ? null : c.timestamps.arrived,
          left: isNewAssignment || !technicianId ? null : c.timestamps.left,
        }
      };
    }));

    if (technicianId && affectedToolIds.length > 0) {
      affectedToolIds.forEach(tId => {
        moveTool(tId, LOCATION_TYPES.TECNICO, technicianId, 'ASIGNACION_RECLAMO');
      });
    }
  }, [moveTool]);


  /**
   * Helper to link a tool to a claim (meaning the assigned tech gets ownership).
   */
  const assignToolToClaim = useCallback((toolId, claimId, user) => {
    const claim = claims.find(c => c.id === claimId);
    if (!claim) return;
    
    // Si el reclamo ya tiene técnico, se le asigna la herramienta al técnico
    // Esta función podría usarse al crear un reclamo (no tiene tech) pero vamos a suponer que la asignación
    // de la herramienta en "Nuevo Reclamo" solo vincula el ID al array toolIds del reclamo, y luego cuando
    // se asigna técnico al reclamo, la herramienta viaja.
    // Para simplificar, la asignación la haremos en `assignClaim`.
  }, [claims]);

  const releaseClaim = useCallback((claimId) => {
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId) return c;
      return {
        ...c,
        technicianId: null,
        status: 'pending',
        timestamps: { ...c.timestamps, assigned: null, arrived: null },
      };
    }));
  }, []);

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
    const now = new Date().toISOString();
    const remitoNumber = `R-2024-${String(Math.floor(1000 + Math.random() * 9000))}`;
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId) return c;
      const execMinutes = c.timestamps.arrived
        ? (Date.now() - new Date(c.timestamps.arrived).getTime()) / 60000
        : 0;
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
  }, []);

  const markBilled = useCallback((claimId, amount) => {
    setClaims(prev => prev.map(c => {
      if (c.id !== claimId || !c.remito) return c;
      return { ...c, remito: { ...c.remito, billed: true, amount } };
    }));
  }, []);

  const reorderClaims = useCallback((newOrderIds) => {
    setClaims(prev => {
      const claimsMap = new Map(prev.map(c => [c.id, c]));
      const ordered = [];
      // Put claims in the new order
      newOrderIds.forEach(id => {
        if (claimsMap.has(id)) {
          ordered.push(claimsMap.get(id));
          claimsMap.delete(id);
        }
      });
      // Append any claims that weren't in the newOrderIds (safety)
      return [...ordered, ...Array.from(claimsMap.values())];
    });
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

  return (
    <AppContext.Provider value={{
      claims,
      addClaim,
      updateClaim,
      assignClaim,
      markArrived,
      releaseClaim,
      markLeft,
      markBilled,
      problems,
      addProblemType,
      getPerformanceData,
      getGlobalProblemDuration,
      tools,
      toolMovements,
      moveTool,
      getStaleTools,
      reorderClaims,
      moveClaimInBoard
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
