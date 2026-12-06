import { beforeEach, describe, expect, it } from 'vitest';
import { clearAll, load, remove, save } from './storage';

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

  it('usa el prefijo y versión en la clave', () => {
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
});
