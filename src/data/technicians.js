export const technicians = [
  { id: 'tech1', name: 'David', lastName: 'Martínez', phone: '11-4500-0001', avatar: 'DM', color: '#E8813A' },
  { id: 'tech2', name: 'Angel', lastName: 'Romero', phone: '11-4500-0002', avatar: 'AR', color: '#3AB8E8' },
  { id: 'tech3', name: 'Eduardo', lastName: 'García', phone: '11-4500-0003', avatar: 'EG', color: '#3AE87A' },
  { id: 'tech4', name: 'Jonathan', lastName: 'López', phone: '11-4500-0004', avatar: 'JL', color: '#E83A8F' },
  { id: 'tech5', name: 'Alan', lastName: 'Fernández', phone: '11-4500-0005', avatar: 'AF', color: '#A63AE8' },
  { id: 'tech6', name: 'Kevin', lastName: 'Sánchez', phone: '11-4500-0006', avatar: 'KS', color: '#E8D83A' },
  { id: 'tech7', name: 'Juan', lastName: 'Díaz', phone: '11-4500-0007', avatar: 'JD', color: '#E85A3A' },
];

export const getTechById = (id) => technicians.find(t => t.id === id);
