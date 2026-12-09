// Mock data for the repair shop frontend
export const owners = [
  { id: 'ownerA', name: 'Owner A' },
  { id: 'ownerB', name: 'Owner B' },
];

export const shops = [
  { id: 'shopA1', name: 'A - Main Street', ownerId: 'ownerA', active: true },
  { id: 'shopA2', name: 'A - Downtown', ownerId: 'ownerA', active: true },
  { id: 'shopB1', name: 'B - Central', ownerId: 'ownerB', active: true },
];

export const users = [
  // Receptionists
  { id: 'recA1', role: 'receptionist', shopId: 'shopA1', name: 'Rec A1' },
  { id: 'recA2', role: 'receptionist', shopId: 'shopA2', name: 'Rec A2' },
  { id: 'recB1', role: 'receptionist', shopId: 'shopB1', name: 'Rec B1' },
  // Technicians
  { id: 'techA1', role: 'technician', shopId: 'shopA1', name: 'Tech A1' },
  { id: 'techA2', role: 'technician', shopId: 'shopA2', name: 'Tech A2' },
  { id: 'techB1', role: 'technician', shopId: 'shopB1', name: 'Tech B1' },
];

export const customers = [
  { id: 'cust1', name: 'Alice', phone: '555-0101' },
  { id: 'cust2', name: 'Bob', phone: '555-0202' },
];

export const phones = [
  { id: 'phone1', customerId: 'cust1', brand: 'Apple', model: 'iPhone 13', imei: '111111111111111' },
  { id: 'phone2', customerId: 'cust2', brand: 'Samsung', model: 'Galaxy S22', imei: '222222222222222' },
];
