import React from 'react';
export default function Pagination({ pagination, onChange }) {
  if (!pagination) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="button secondary" disabled={pagination.page <= 1} onClick={() => onChange(pagination.page - 1)}>Previous</button>
      <span>Page {pagination.page} of {pagination.totalPages}</span>
      <button type="button" className="button secondary" disabled={pagination.page >= pagination.totalPages} onClick={() => onChange(pagination.page + 1)}>Next</button>
    </nav>
  );
}
