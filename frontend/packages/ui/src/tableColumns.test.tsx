import { Table } from '@mantine/core';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from './test/render';
import { col, dataTableProps } from './tableColumns';

describe('tableColumns', () => {
  it('열 종류별 정렬이 설계 2-3과 같다', () => {
    expect(col.text.ta).toBe('left');
    expect(col.num.ta).toBe('right');
    expect(col.date.ta).toBe('left');
    expect(col.status.ta).toBe('center');
    expect(col.check.ta).toBe('center');
    expect(col.action.ta).toBe('center');
  });

  it('고정 폭 열은 폭이 있고 텍스트 열은 폭이 없다(남는 폭)', () => {
    expect(col.text).not.toHaveProperty('w');
    expect(col.num.w).toBe(96);
    expect(col.date.w).toBe(170);
    expect(col.status.w).toBe(112);
    expect(col.check.w).toBe(48);
    expect(col.action.w).toBe(128);
  });

  it('숫자와 날짜 열은 tabular-nums다', () => {
    expect(col.num.style.fontVariantNumeric).toBe('tabular-nums');
    expect(col.date.style.fontVariantNumeric).toBe('tabular-nums');
  });

  it('머리글과 칸에 같은 프리셋을 펼치면 같은 정렬이 적용된다', () => {
    renderWithProviders(
      <Table {...dataTableProps}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th {...col.num}>정원</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          <Table.Tr>
            <Table.Td {...col.num}>20</Table.Td>
          </Table.Tr>
        </Table.Tbody>
      </Table>,
    );
    const head = screen.getByRole('columnheader', { name: '정원' });
    const cell = screen.getByRole('cell', { name: '20' });
    expect(head.getAttribute('style')).toContain('text-align: right');
    expect(cell.getAttribute('style')).toContain('text-align: right');
    expect(head.getAttribute('style')).toContain('tabular-nums');
  });
});
