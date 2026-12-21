'use client';

import { ClipLoader } from 'react-spinners';

const LoadingModal = () => (
  <div role="status" aria-label="Loading" className="fixed inset-0 z-50 flex items-center justify-center bg-gray-100/50">
    <ClipLoader size={40} color="#0284c7" />
  </div>
);

export default LoadingModal;
