import React, { createContext, useContext } from 'react';
import { usePersistentState } from '../hooks/usePersistentState';
import { api, setToken } from '../lib/api';

const AuthContext = createContext(null);

export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  TECH: 'tech',
};

export const USERS = [
  {
    id: 'u001',
    name: 'ADMIN',
    role: ROLES.SUPER_ADMIN,
    technicianId: null,
    avatar: 'AD',
    color: '#E8813A',
    description: 'Panel de Control · Acceso total',
  },
  {
    id: 'u002',
    name: 'Edith',
    role: ROLES.ADMIN,
    technicianId: null,
    avatar: 'ED',
    color: '#3AB8E8',
    description: 'Administración · Reclamos y facturación',
  },
  {
    id: 'u003',
    name: 'David',
    role: ROLES.TECH,
    technicianId: 'tech1',
    avatar: 'DM',
    color: '#E8813A',
    description: 'Técnico · Vista móvil',
  },
  {
    id: 'u004',
    name: 'Angel',
    role: ROLES.TECH,
    technicianId: 'tech2',
    avatar: 'AR',
    color: '#3AB8E8',
    description: 'Técnico · Vista móvil',
  },
  {
    id: 'u005',
    name: 'Eduardo',
    role: ROLES.TECH,
    technicianId: 'tech3',
    avatar: 'EG',
    color: '#3AE87A',
    description: 'Técnico · Vista móvil',
  },
];

export function AuthProvider({ children }) {
  const [user, setUser] = usePersistentState('session', null);

  // Autentica contra la API. Si el servidor no responde (error de red),
  // cae al modo demo local para no romper la demo offline.
  const login = async (userData, password) => {
    if (!password) throw new Error('Ingresá tu contraseña');
    try {
      const { token, user: apiUser } = await api.login(userData.id, password);
      setToken(token);
      setUser(apiUser);
      return { mode: 'server' };
    } catch (err) {
      if (err.status === undefined) {
        setUser(userData);
        return { mode: 'demo' };
      }
      throw err;
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
