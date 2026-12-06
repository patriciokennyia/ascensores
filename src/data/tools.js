export const TOOL_CATEGORIES = {
  ALTO_VALOR: 'alto_valor',
  REPARACION: 'reparacion',
};

export const LOCATION_TYPES = {
  TECNICO: 'tecnico',
  EDIFICIO: 'edificio',
  OFICINA: 'oficina',
};

export const initialTools = [
  {
    id: 't001',
    name: 'Soldadora Inverter Soltec',
    category: TOOL_CATEGORIES.ALTO_VALOR,
    imageUrl: '/assets/tools/soldadora.png',
    description: 'Marca roja en el asa',
    location: { type: LOCATION_TYPES.OFICINA, id: 'oficina' }, // id can be techId, buildingId, or 'oficina'
  },
  {
    id: 't002',
    name: 'Amoladora Angular Bosch',
    category: TOOL_CATEGORIES.ALTO_VALOR,
    imageUrl: 'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
    description: 'Etiqueta azul',
    location: { type: LOCATION_TYPES.OFICINA, id: 'oficina' },
  },
  {
    id: 't003',
    name: 'Taladro Percutor Dewalt',
    category: TOOL_CATEGORIES.ALTO_VALOR,
    imageUrl: '/assets/tools/taladro.png',
    description: 'Punta metálica rota en borde',
    location: { type: LOCATION_TYPES.TECNICO, id: 'tech1' }, // David
  },
  {
    id: 't004',
    name: 'Bomba de Agua Czerweny 1HP',
    category: TOOL_CATEGORIES.REPARACION,
    imageUrl: 'https://images.unsplash.com/photo-1616423640778-28d1b53229bd?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
    description: 'Retirado de edificio',
    location: { type: LOCATION_TYPES.OFICINA, id: 'oficina' },
  },
  {
    id: 't005',
    name: 'Motor Electromecánico 3HP',
    category: TOOL_CATEGORIES.REPARACION,
    imageUrl: 'https://images.unsplash.com/photo-1496247749665-49cf5b1022e9?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80',
    description: 'Reparado listo para instalar',
    location: { type: LOCATION_TYPES.OFICINA, id: 'oficina' },
  }
];

export const initialToolMovements = [
  {
    id: 'tm001',
    toolId: 't003',
    date: new Date(Date.now() - 86400000 * 2).toISOString(), // 2 days ago
    from: { type: LOCATION_TYPES.OFICINA, id: 'oficina' },
    to: { type: LOCATION_TYPES.TECNICO, id: 'tech1' },
    user: 'ADMIN', // Quién hizo el movimiento
  }
];
