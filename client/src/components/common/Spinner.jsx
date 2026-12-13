import React from 'react';
export default function Spinner({ label = 'Loading' }) {
  return <div className="spinner-wrap" role="status"><span className="spinner" aria-hidden="true"></span><span>{label}…</span></div>;
}
