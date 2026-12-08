import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NavBar = () => {
  const { token, role, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link
        to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'}
        className="navbar-brand"
      >
        <span className="brand-mark">+</span>
        <span>MediSlot</span>
      </Link>

      <div className="navbar-links">
        {!token && <Link to="/">Login</Link>}

        {token && role === 'patient' && (
          <>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}

        {token && role === 'doctor' && (
          <Link to="/doctor">Doctor Panel</Link>
        )}

        {token && (
          <>
            <span className="nav-user">
              <span className="nav-user-avatar">{user?.name?.charAt(0) || 'U'}</span>
              <span>{user?.name}</span>
            </span>
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
};

export default NavBar;
