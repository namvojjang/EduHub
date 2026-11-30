import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PageHeader } from './PageHeader';
import { renderWithProviders } from './test/render';

describe('PageHeader', () => {
  it('경로·제목·meta·설명·동작을 보여 준다', () => {
    renderWithProviders(
      <MemoryRouter>
        <PageHeader
          breadcrumbs={[{ label: '교육과정', to: '/courses' }, { label: '상세' }]}
          title="Spring 입문"
          meta={<span>운영 중</span>}
          description="설명 문구"
          actions={<button>목록으로</button>}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Spring 입문' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '교육과정' })).toHaveAttribute('href', '/courses');
    expect(screen.getByText('상세')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('운영 중')).toBeInTheDocument();
    expect(screen.getByText('설명 문구')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '목록으로' })).toBeInTheDocument();
  });

  it('경로 없이 제목만 그릴 수 있다', () => {
    renderWithProviders(
      <MemoryRouter>
        <PageHeader title="내 신청 내역" />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: '내 신청 내역' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
