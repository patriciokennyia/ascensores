import { beforeEach, describe, expect, it } from 'vitest';
import { clearAll, exportAll, importAll, load, remove, save } from './storage';

beforeEach(() => {
  window.localStorage.clear();
});

describe('storage', () => {
  it('devuelve el fallback cuando no hay valor guardado', () => {
    expect(load('inexistente', { a: 1 })).toEqual({ a: 1 });
  });

  it('guarda y recupera valores', () => {
    save('x', { a: 2 });
    expect(load('x', null)).toEqual({ a: 2 });
  });

  it('usa el prefijo y version en la clave', () => {
    save('x', 1);
    const keys = Object.keys(window.localStorage);
    expect(keys.some((k) => k.startsWith('drp:x:v'))).toBe(true);
  });

  it('elimina una clave con remove', () => {
    save('x', 1);
    remove('x');
    expect(load('x', null)).toBeNull();
  });

  it('clearAll solo borra claves del proyecto', () => {
    save('a', 1);
    window.localStorage.setItem('otra-app', 'zzz');
    clearAll();
    expect(load('a', null)).toBeNull();
    expect(window.localStorage.getItem('otra-app')).toBe('zzz');
  });

  it('exporta e importa solo claves drp', () => {
    save('claims', [{ id: 'c1' }]);
    window.localStorage.setItem('otra-app', 'zzz');
    const snapshot = exportAll();
    expect(snapshot.app).toBe('drp-ascensores');
    expect(Object.keys(snapshot.data).every((k) => k.startsWith('drp:'))).toBe(true);

    window.localStorage.clear();
    window.localStorage.setItem('otra-app', 'keep');
    const ok = importAll(snapshot);
    expect(ok).toBe(true);
    expect(load('claims', null)).toEqual([{ id: 'c1' }]);
    expect(window.localStorage.getItem('otra-app')).toBe('keep');
  });

  it('importAll rechaza payload invalido', () => {
    save('a', 1);
    expect(importAll(null)).toBe(false);
    expect(importAll({})).toBe(false);
    expect(load('a', null)).toBe(1);
  });
});
