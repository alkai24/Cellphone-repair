import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const HomePage = () => {
  const { user, currentShop } = useAuth();

  return (
    <div className="p-4">
      <h2 className="text-xl mb-2">Welcome</h2>
      {user ? (
        <div>
          <p>
            Logged in as: <strong>{user.role}</strong>
          </p>
          {user.role === 'owner' && (
            <p>
              Current shop: {currentShop ? currentShop.name : 'All My Shops'}
            </p>
          )}
          {(user.role === 'receptionist' || user.role === 'technician') && (
            <p>Shop ID: {user.shopId}</p>
          )}
          {user.role === 'customer' && (
            <p>Customer ID: {user.customerId}</p>
          )}
        </div>
      ) : (
        <p>Please log in.</p>
      )}
    </div>
  );
};

export default HomePage;
