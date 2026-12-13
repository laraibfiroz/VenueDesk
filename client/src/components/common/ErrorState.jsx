import React from 'react';
export default function ErrorState({ message = 'Something went wrong.', retry }) {
  return <div className="error-state" role="alert"><p>{message}</p>{retry && <button className="button secondary" type="button" onClick={retry}>Retry</button>}</div>;
}
