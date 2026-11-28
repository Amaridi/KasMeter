import { memo, type ReactNode } from 'react';
import s from './DataTable.module.css';

export interface Column<T> { key: string; header: string; render: (row: T) => ReactNode; align?: 'right'; width?: number; nowrap?: boolean }
export interface DataTableProps<T> { columns: readonly Column<T>[]; rows: readonly T[]; rowKey: (row: T) => string; minWidth?: number }

function DataTableInner<T>({ columns, rows, rowKey, minWidth = 860 }: DataTableProps<T>) {
  return (
    <table className={s.table} style={{ minWidth }}>
      <thead>
        <tr>{columns.map((c) => <th key={c.key} scope="col" className={c.align ? s.right : undefined} style={c.width ? { width: c.width } : undefined}>{c.header}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={rowKey(r)}>
            {columns.map((c) => <td key={c.key} className={[c.align && s.right, c.nowrap && s.nowrap].filter(Boolean).join(' ') || undefined}>{c.render(r)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
/** Rows stay a plain list: mock volumes are small. Paginate server-side when real logs arrive. */
export const DataTable = memo(DataTableInner) as typeof DataTableInner;
