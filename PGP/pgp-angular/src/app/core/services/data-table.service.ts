import { Injectable } from '@angular/core';
import DataTable from 'datatables.net-bs5';
import type { Api } from 'datatables.net';

export interface DataTableInitOptions {
  pageLength?: number;
  order?: (number | string)[][];
  /** Column indexes that cannot be sorted */
  nonSortable?: number[];
  /** Column indexes without search inputs */
  nonSearchable?: number[];
}

@Injectable({ providedIn: 'root' })
export class DataTableService {
  /** Initialize DataTables with per-column search row in thead. */
  init(table: HTMLTableElement, options: DataTableInitOptions = {}): Api {
    this.destroy(table);

    const hasSearchRow = table.querySelector('thead tr.dt-column-search') !== null;

    const api = new DataTable(table, {
      pageLength: options.pageLength ?? 10,
      lengthMenu: [[10, 25, 50, 100], [10, 25, 50, 100]],
      order: (options.order ?? []) as never,
      orderCellsTop: hasSearchRow,
      columnDefs: [
        { orderable: false, targets: options.nonSortable ?? [] },
        { searchable: false, targets: options.nonSearchable ?? [] }
      ],
      language: {
        search: 'Global search:',
        lengthMenu: 'Show _MENU_ entries',
        info: 'Showing _START_ to _END_ of _TOTAL_ entries',
        infoEmpty: 'Showing 0 to 0 of 0 entries',
        zeroRecords: 'No matching records found',
        paginate: { first: '«', last: '»', next: '›', previous: '‹' }
      },
      initComplete() {
        const dt = this.api();
        const searchRow = table.querySelector('thead tr.dt-column-search')
          ?? table.querySelector('tfoot tr.dt-column-search');
        if (!searchRow) return;

        searchRow.querySelectorAll<HTMLInputElement>('input[data-dt-col]').forEach(input => {
          const colIdx = Number(input.dataset['dtCol']);
          if (Number.isNaN(colIdx)) return;

          const handler = () => dt.column(colIdx).search(input.value).draw();
          input.addEventListener('keyup', handler);
          input.addEventListener('change', handler);
        });
      }
    });

    return api;
  }

  /** Tear down DataTables and remove any leftover wrapper markup. */
  destroy(table: HTMLTableElement | null | undefined): void {
    if (!table) return;

    if (DataTable.isDataTable(table)) {
      new DataTable(table).destroy();
    }

    const wrapper = table.closest('.dataTables_wrapper');
    if (wrapper?.parentElement) {
      wrapper.parentElement.insertBefore(table, wrapper);
      wrapper.remove();
    }
  }
}
