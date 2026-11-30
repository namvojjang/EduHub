import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatCard } from './StatCard';
import { renderWithProviders } from './test/render';

describe('StatCard', () => {
  it('라벨·값·단위를 보여 준다', () => {
    renderWithProviders(
      <StatCard label="신청 확정" value={4} unit="건" icon={<span>i</span>} color="teal" />,
    );
    expect(screen.getByText('신청 확정')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('건')).toBeInTheDocument();
  });

  it('단위가 없으면 단위를 그리지 않는다', () => {
    renderWithProviders(<StatCard label="수료" value="0" icon={<span>i</span>} color="indigo" />);
    expect(screen.queryByText('건')).not.toBeInTheDocument();
  });
});
