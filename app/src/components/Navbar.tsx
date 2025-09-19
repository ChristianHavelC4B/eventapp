import { Link, useLocation } from 'react-router-dom';

function Navbar() {
  const location = useLocation();

  return (
    <nav className="bg-white/95 backdrop-blur-sm shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="text-2xl font-bold text-gray-800">
            EventHub
          </Link>

          <div className="hidden md:block">
            <p className="text-gray-600">
              Discover & Register for Events
            </p>
          </div>

          <div className="text-sm text-gray-500">
            {location.pathname === '/' && 'Browse Events'}
            {location.pathname.includes('/events/') && !location.pathname.includes('/register') && 'Event Details'}
            {location.pathname.includes('/register') && 'Registration'}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;