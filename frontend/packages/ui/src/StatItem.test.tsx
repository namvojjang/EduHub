import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatItem } from './StatItem';
import { renderWithProviders } from './test/render';

describe('StatItem', () => {
  it('라벨과 값을 보여 준다', () => {
    renderWithProviders(<StatItem label="회차 수" value="3개" />);
    expect(screen.getByText('회차 수')).toBeInTheDocument();
    expect(screen.getByText('3개')).toBeInTheDocument();
  });
});
