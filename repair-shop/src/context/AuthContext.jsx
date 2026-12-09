import React, { createContext, useContext, useState } from 'react';

// Define possible roles
export const ROLES = {
  OWNER: 'owner',
  RECEPTIONIST: 'receptionist',
  TECHNICIAN: 'technician',
  CUSTOMER: 'customer',
};

// Create AuthContext
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // { role, ownerId?, shopId?, customerId? }
  const [currentShop, setCurrentShop] = useState(null); // shop object for owner/shop staff

  const login = (userInfo) => {
    setUser(userInfo);
    // If owner, default shop to first owned shop
    if (userInfo.role === ROLES.OWNER) {
      // Find first shop owned by this owner
      // We'll fetch via mockApi later, but for now just set null; NavBar will load shops.
      setCurrentShop(null);
    } else if (userInfo.role === ROLES.RECEPTIONIST || userInfo.role === ROLES.TECHNICIAN) {
      setCurrentShop(userInfo.shopId);
    }
  };

  const logout = () => {
    setUser(null);
    setCurrentShop(null);
  };

  const switchShop = (shop) => {
    setCurrentShop(shop);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, currentShop, switchShop }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
