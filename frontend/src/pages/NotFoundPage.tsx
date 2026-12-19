import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="text-center space-y-3">
          <p className="text-4xl font-bold text-indigo-500">404</p>
          <h1 className="text-xl font-semibold text-white">Page not found</h1>
          <p className="text-sm text-gray-400">The page or room URL you requested does not exist.</p>
          <Link
            to="/dashboard"
            className="inline-block mt-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

