import React from 'react';
import { Inbox } from 'lucide-react';

export function DataTable({ columns, data, emptyMessage = 'No records found', onRowClick }) {
  if (!data || data.length === 0) {
    return (
      <div className="empty-state">
        <Inbox size={36} />
        <div className="t">{emptyMessage}</div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <table>
        <thead>
          <tr>
            {columns.map((col, idx) => (
              <th key={col.key || idx} style={col.style || {}}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rIndex) => (
            <tr
              key={row.id || rIndex}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              style={{ cursor: onRowClick ? 'pointer' : 'default' }}
            >
              {columns.map((col, cIndex) => (
                <td key={col.key || cIndex} style={col.tdStyle || {}}>
                  {col.render ? col.render(row, rIndex) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
