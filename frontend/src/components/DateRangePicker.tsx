
import React from 'react';
export default function DateRangePicker({ value, onChange }: { value: {from:string; to:string}; onChange: (v:{from:string; to:string})=>void }){
  return (
    <div className="flex gap-2 items-center">
      <input type="date" value={value.from} onChange={e=>onChange({...value, from:e.target.value})} className="border rounded p-1"/>
      <span>to</span>
      <input type="date" value={value.to} onChange={e=>onChange({...value, to:e.target.value})} className="border rounded p-1"/>
    </div>
  );
}
