import React from 'react';
import { Link } from 'react-router-dom';
export default function NotFoundPage() {
  return <div className="page not-found"><h1>Page not found</h1><p>The page you were looking for does not exist.</p><Link className="button" to="/">Go home</Link></div>;
}
