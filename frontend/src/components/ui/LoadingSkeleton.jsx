import React from 'react';

export const LoadingSkeleton = ({ rows = 5, variant = 'table' }) => {
  if (variant === 'cards') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="bg-[#171B25] border border-[#252B38] rounded-xl p-5 animate-pulse"
          >
            <div className="h-3 w-24 bg-[#252B38] rounded" />
            <div className="h-7 w-36 bg-[#252B38] rounded mt-3" />
            <div className="h-2.5 w-20 bg-[#252B38] rounded mt-3" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-[#171B25] border border-[#252B38] rounded-xl p-5 space-y-3 animate-pulse">
      <div className="h-4 w-48 bg-[#252B38] rounded" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 bg-[#11141C] border border-[#252B38]/60 rounded-lg" />
      ))}
    </div>
  );
};
