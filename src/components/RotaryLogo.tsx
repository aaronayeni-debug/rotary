import React, { useState } from 'react';

interface RotaryLogoProps {
  className?: string;
}

export const RotaryLogo: React.FC<RotaryLogoProps> = ({ className = 'h-10 w-auto' }) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div className={`flex items-center justify-center bg-blue-900 text-amber-400 font-bold rounded-full p-2 ${className}`}>
        <span className="text-xs tracking-wider">ROTARY</span>
      </div>
    );
  }

  return (
    <img
      src="/assets/rotarylekki1.png"
      onError={() => setImgError(true)}
      alt="Rotary Club of Lekki Phase 1"
      className={`${className} object-contain`}
    />
  );
};
