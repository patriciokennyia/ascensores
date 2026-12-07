import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppProvider, useApp } from './AppContext';
import { LOCATION_TYPES } from '../data/tools';

const wrapper = ({ children }) => <AppProvider>{children}</AppProvider>;

const findTool = (result, id) => result.current.tools.find((t) => t.id === id);
const findClaim = (result, id) => result.current.claims.find((c) => c.id === id);

beforeEach(() => {
  window.localStorage.clear();
});

describe('AppContext - flujo de herramientas', () => {
  it('mueve herramientas al asignar un reclamo y las devuelve al liberar', () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    expect(findTool(result, 't001').location.type).toBe(LOCATION_TYPES.OFICINA);

    act(() => result.current.moveClaimInBoard('c007', 'tech1', 0));

    expect(findClaim(result, 'c007').technicianId).toBe('tech1');
    expect(findTool(result, 't001').location).toEqual(
      expect.objectContaining({ type: LOCATION_TYPES.TECNICO, id: 'tech1' }),
    );

    act(() => result.current.releaseClaim('c007'));

    expect(findClaim(result, 'c007').technicianId).toBeNull();
    expect(findTool(result, 't001').location.type).toBe(LOCATION_TYPES.OFICINA);
  });

  it('devuelve las herramientas al cerrar el servicio', () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    act(() => result.current.moveClaimInBoard('c007', 'tech2', 0));
    act(() => result.current.markArrived('c007'));
    act(() => result.current.markLeft('c007', { fault: 'prueba' }));

    expect(findClaim(result, 'c007').status).toBe('done');
    expect(findClaim(result, 'c007').remito).not.toBeNull();
    expect(findTool(result, 't001').location.type).toBe(LOCATION_TYPES.OFICINA);
  });

  it('reagenda un reclamo y vuelve a pendiente sin técnico', () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    act(() => result.current.scheduleNextDay('c001'));

    const claim = findClaim(result, 'c001');
    expect(claim.status).toBe('pending');
    expect(claim.technicianId).toBeNull();
  });

  it('registra y recupera la última inspección de mantenimiento', () => {
    const { result } = renderHook(() => useApp(), { wrapper });

    expect(result.current.getLastInspection('b001')).toBeNull();

    let first;
    act(() => {
      first = result.current.addInspection('b001');
    });

    expect(result.current.inspections).toHaveLength(1);
    expect(result.current.getLastInspection('b001').id).toBe(first.id);
    expect(first.certificate).toMatch(/^CERT-\d{4}-\d{4}$/);

    act(() => {
      result.current.addInspection('b002', { engineer: 'Ing. Laura P.' });
    });

    expect(result.current.getLastInspection('b002').engineer).toBe('Ing. Laura P.');
    expect(result.current.getLastInspection('b001').id).toBe(first.id);
  });
});
