import { Button } from '@mantine/core';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Panel } from './Panel';
import { renderWithProviders } from './test/render';

describe('Panel', () => {
  it('제목·보조·동작·본문을 보여 주고 제목으로 영역 이름을 준다', () => {
    renderWithProviders(
      <Panel title="회차" description="3건" icon={<span>i</span>} action={<Button>추가</Button>}>
        <p>본문</p>
      </Panel>,
    );
    expect(screen.getByRole('heading', { level: 3, name: '회차' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '회차' })).toBeInTheDocument();
    expect(screen.getByText('3건')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '추가' })).toBeInTheDocument();
    expect(screen.getByText('본문')).toBeInTheDocument();
  });
});
