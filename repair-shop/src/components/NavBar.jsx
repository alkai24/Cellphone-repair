import React from 'react';
import { Link, useNavigate } from "react-router-dom";
import { useAuth, ROLES } from '../context/AuthContext.jsx';
import { getShops } from '../api/mockApi.js';

const NavBar = () => {
  const { user, logout, currentShop, switchShop } = useAuth();
  const navigate = useNavigate();
  const [ownerShops, setOwnerShops] = React.useState([]);

  React.useEffect(() => {
    if (user && user.role === ROLES.OWNER) {
      const shops = getShops(user);
      setOwnerShops(shops);
    }
  }, [user]);

  const handleShopChange = (e) => {
    const shopId = e.target.value;
    const selected = ownerShops.find((s) => s.id === shopId);
    switchShop(selected);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="logo">
        <Link to="/" className="logo">
          RepairShop
        </Link>
      </div>
      {user && (
        <div className="user-info">
          <span>
            Role: <strong>{user.role}</strong>
          </span>
          {user.role === ROLES.OWNER && ownerShops.length > 0 && (
            <select
              value={currentShop ? currentShop.id : ''}
              onChange={handleShopChange}
              className="select"
            >
              <option value="">All My Shops</option>
              {ownerShops.map((shop) => (
                <option key={shop.id} value={shop.id}>
                  {shop.name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      <button onClick={handleLogout} className="btn-outline">
        Logout
      </button>
    </nav>
  );
};

export default NavBar;
