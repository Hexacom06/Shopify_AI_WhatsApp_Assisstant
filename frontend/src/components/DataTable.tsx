import React from 'react';
export default function DataTable<T>({ columns, rows, keyField }: { columns: {key: keyof T; label: string}[]; rows: T[]; keyField: keyof T }){
  return (
    <table className="w-full text-sm border-collapse">
      <thead><tr>{columns.map(c=> <th key={String(c.key)} className="text-left border-b p-2">{c.label}</th>)}</tr></thead>
      <tbody>
        {rows.map((r: T)=> (
          <tr key={String(r[keyField])}>
            {columns.map(c=> <td key={String(c.key)} className="border-b p-2">{String(r[c.key])}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
