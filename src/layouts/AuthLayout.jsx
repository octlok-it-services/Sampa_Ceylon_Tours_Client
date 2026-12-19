import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-forest-800 via-forest-700 to-forest-900 p-4">
      <Outlet />
    </div>
  );
}
