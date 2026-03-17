
import React from 'react';
export default function Toggle({ checked, onChange }: { checked: boolean; onChange: (v:boolean)=>void }){
  return (
    <button type="button" onClick={()=>onChange(!checked)} className={"w-12 h-6 rounded-full p-1 " + (checked?'bg-green-500':'bg-gray-300')}>
      <div className={"bg-white w-4 h-4 rounded-full transition-transform " + (checked?'translate-x-6':'')}></div>
    </button>
  );
}
