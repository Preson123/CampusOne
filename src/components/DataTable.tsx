import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  keyExtractor: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
  minWidthClass?: string;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your filters or search criteria.',
  onRowClick,
  minWidthClass = 'min-w-[600px]',
}: DataTableProps<T>) {
  const [sortState, setSortState] = useState<{
    key: string;
    dir: 'asc' | 'desc';
  } | null>(null);

  const sortedData = useMemo(() => {
    if (!sortState) return data;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col?.sortValue) return data;

    const getVal = col.sortValue;
    return [...data].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (av < bv) return sortState.dir === 'asc' ? -1 : 1;
      if (av > bv) return sortState.dir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, columns, sortState]);

  const toggleSort = (col: DataTableColumn<T>) => {
    if (!col.sortValue) return;
    setSortState((prev) => {
      if (!prev || prev.key !== col.key) {
        return { key: col.key, dir: 'asc' };
      }
      if (prev.dir === 'asc') {
        return { key: col.key, dir: 'desc' };
      }
      return null;
    });
  };

  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-6 py-10 text-center">
        <p className="text-sm font-semibold text-[#0B1E3B]">{emptyTitle}</p>
        <p className="mt-1 text-xs text-slate-500">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className={`w-full ${minWidthClass} text-left text-sm`}>
        <thead>
          <tr className="border-b border-slate-200 text-xs font-bold tracking-wider text-slate-500 uppercase">
            {columns.map((col) => {
              const alignClass =
                col.align === 'right'
                  ? 'text-right'
                  : col.align === 'center'
                    ? 'text-center'
                    : 'text-left';
              const isSorted = sortState?.key === col.key;

              return (
                <th key={col.key} className={`py-3 pr-4 last:pr-0 ${alignClass}`}>
                  {col.sortValue ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col)}
                      className={`inline-flex items-center gap-1 font-bold tracking-wider uppercase transition hover:text-[#0B1E3B] ${
                        isSorted ? 'text-[#0B1E3B]' : ''
                      }`}
                    >
                      <span>{col.header}</span>
                      {isSorted ? (
                        sortState.dir === 'asc' ? (
                          <ArrowUp className="h-3 w-3 text-cyan-600" />
                        ) : (
                          <ArrowDown className="h-3 w-3 text-cyan-600" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-45" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {sortedData.map((row) => (
            <tr
              key={keyExtractor(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`transition-colors hover:bg-slate-50/80 ${
                onRowClick ? 'cursor-pointer' : ''
              }`}
            >
              {columns.map((col) => {
                const alignClass =
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                      ? 'text-center'
                      : 'text-left';

                return (
                  <td
                    key={col.key}
                    className={`py-3.5 pr-4 last:pr-0 ${alignClass} ${col.className ?? ''}`}
                  >
                    {col.render(row)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
