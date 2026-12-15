import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-800 mb-4">404</h1>
        <p className="text-xl text-gray-600 mb-8">Page not found</p>
        <Link to="/" className="bg-blue-500 text-white px-6 py-2 rounded hover:bg-blue-600">
          Go Home
        </Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
