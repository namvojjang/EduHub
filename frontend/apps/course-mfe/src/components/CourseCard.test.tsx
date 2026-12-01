import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render';
import { CourseCard } from './CourseCard';

describe('CourseCard', () => {
  it('분류, 제목, 상세로 가는 링크를 보여 준다', () => {
    renderWithProviders(
      <MemoryRouter>
        <CourseCard id={7} title="Java 기초" category="개발" />
      </MemoryRouter>,
    );

    expect(screen.getByText('개발')).toBeInTheDocument();
    expect(screen.getByText('Java 기초')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Java 기초 자세히 보기' })).toHaveAttribute(
      'href',
      '/courses/7',
    );
  });

  it('id가 없으면 링크 대신 비활성 버튼을 보여 준다', () => {
    renderWithProviders(
      <MemoryRouter>
        <CourseCard title="Java 기초" category="개발" />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Java 기초 자세히 보기' })).toBeDisabled();
  });

  it('분류별 커버 그라데이션과 아이콘 타일(데이터는 chart-bar)을 쓴다', () => {
    renderWithProviders(
      <MemoryRouter>
        <CourseCard id={1} title="SQL" category="데이터" />
      </MemoryRouter>,
    );

    // 오로라 배경: 데이터 바탕색 + 분류색(cyan) 빛, 그 위 유리 도형
    const coverStyle = screen.getByTestId('course-cover').getAttribute('style');
    expect(coverStyle).toContain('--eduhub-cover-data-a');
    expect(coverStyle).toContain('--mantine-color-cyan-4');
    expect(screen.getByTestId('course-cover-glass')).toBeInTheDocument();
    expect(screen.getByTestId('course-icon-tile').querySelector('svg')).toHaveClass(
      'tabler-icon-chart-bar',
    );
  });

  it('목록에 없는 분류는 공통 커버와 school 아이콘을 쓴다', () => {
    renderWithProviders(
      <MemoryRouter>
        <CourseCard id={1} title="기타" category="기타" />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('course-cover').getAttribute('style')).toContain(
      '--eduhub-cover-common-a',
    );
    expect(screen.getByTestId('course-icon-tile').querySelector('svg')).toHaveClass(
      'tabler-icon-school',
    );
  });

  it('링크 글자는 자세히이다', () => {
    renderWithProviders(
      <MemoryRouter>
        <CourseCard id={3} title="Java 기초" category="개발" />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Java 기초 자세히 보기' })).toHaveTextContent(
      /^자세히$/,
    );
  });
});
