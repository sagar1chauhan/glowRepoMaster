import React from 'react';
import logoImg from '../assets/logo.png';

interface LogoProps {
  className?: string;
}

const Logo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <img
        src={logoImg}
        alt="GlowRep Logo"
        className="w-full h-full object-contain"
      />
    </div>
  );
};

export default Logo;
