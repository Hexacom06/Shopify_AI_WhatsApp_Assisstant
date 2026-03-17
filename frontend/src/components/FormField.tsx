
import React from 'react';
export default function FormField({ label, children }: React.PropsWithChildren<{label:string}>){
  return (
    <label className="block mb-3">
      <div className="text-sm text-gray-600 mb-1">{label}</div>
      {children}
    </label>
  );
}
