import React from 'react';

interface RotaryLogoProps {
  className?: string;
}

export const RotaryLogo: React.FC<RotaryLogoProps> = ({ className = 'w-10 h-10' }) => {
  return (
    <img
      src="/assets/rotarylekki.png"
      alt="Rotary Club of Lekki Golden"
      className={className}
      style={{ objectFit: 'contain' }}
    />
  );
};
