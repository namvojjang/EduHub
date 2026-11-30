import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DateTile } from './DateTile';
import { renderWithProviders } from './test/render';

describe('DateTile', () => {
  it('월·일을 보여 주고 aria-label을 준다', () => {
    renderWithProviders(<DateTile date="2026-12-01T09:00:00" />);
    expect(screen.getByRole('img', { name: '12월 1일' })).toBeInTheDocument();
    expect(screen.getByText('12월')).toBeInTheDocument();
    expect(screen.getByText('01')).toBeInTheDocument();
  });

  it('날짜 형식이 아니면 안전하게 대체 표시', () => {
    renderWithProviders(<DateTile date="" />);
    expect(screen.getByRole('img', { name: '날짜 없음' })).toBeInTheDocument();
  });
});
