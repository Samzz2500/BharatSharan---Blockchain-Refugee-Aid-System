// Role enum mirrors the Solidity enum
export const ROLE = {
  None: 0,
  Refugee: 1,
  Government: 2,
  NGO: 3,
};

export const ROLE_LABELS = {
  0: 'None',
  1: 'Refugee',
  2: 'Government',
  3: 'NGO',
};

export const STATUS_LABELS = ['Pending', 'Approved', 'Rejected', 'Fulfilled'];

export const STATUS_COLORS = {
  Pending:   'bg-amber-50 text-amber-700 border-amber-200',
  Approved:  'bg-blue-50 text-blue-700 border-blue-200',
  Rejected:  'bg-red-50 text-red-700 border-red-200',
  Fulfilled: 'bg-green-50 text-green-700 border-green-200',
};

export const AID_TYPES = ['Food', 'Medical', 'Shelter', 'Education', 'Legal Aid', 'Clothing', 'Cash', 'Other'];

export const AID_ICONS = {
  Food: '🍱', Medical: '💊', Shelter: '🏠', Education: '📚',
  'Legal Aid': '⚖️', Clothing: '👕', Cash: '💵', Other: '📦',
};
