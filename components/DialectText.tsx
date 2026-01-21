
import React from 'react';

interface DialectTextProps {
  phraseId: number;
  english: string;
  egyptianFallback: string;
  targetDialect: string;
  className?: string;
}

export const DialectText: React.FC<DialectTextProps> = ({ egyptianFallback, className }) => {
  // Now strictly returning the saved Egyptian fallback to avoid AI calls during learning
  return <span className={`arabic ${className}`}>{egyptianFallback}</span>;
};
