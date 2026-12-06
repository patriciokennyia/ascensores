export const technicians = [
  { id: 'tech1', name: 'David', lastName: 'Martínez', phone: '11-4500-0001', avatar: 'DM', color: '#E8813A' },
  { id: 'tech2', name: 'Angel', lastName: 'Romero', phone: '11-4500-0002', avatar: 'AR', color: '#3AB8E8' },
  { id: 'tech3', name: 'Eduardo', lastName: 'García', phone: '11-4500-0003', avatar: 'EG', color: '#3AE87A' },
];

export const getTechById = (id) => technicians.find(t => t.id === id);
