import { createContext, useContext } from 'react';

export const RoleContext = createContext({
  role: 0,
  roleLoading: false,
  refreshRole: () => {},
});

export const useRole = () => useContext(RoleContext);
