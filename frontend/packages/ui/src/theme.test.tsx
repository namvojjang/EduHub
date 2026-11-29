import { Badge } from '@mantine/core';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from './test/render';
import { eduhubCssVariablesResolver, eduhubTheme } from './theme';

describe('eduhubTheme', () => {
  it('간격·모서리·글자 크기·줄 높이가 시안 값이다', () => {
    expect(eduhubTheme.spacing?.lg).toBe('24px');
    expect(eduhubTheme.radius?.lg).toBe('14px');
    expect(eduhubTheme.fontSizes?.md).toBe('14px');
    expect(eduhubTheme.lineHeights?.md).toBe('1.57');
  });

  it('그림자 sm은 2겹이다', () => {
    expect(eduhubTheme.shadows?.sm).toBe(
      '0 1px 2px rgba(0, 0, 0, 0.04), 0 6px 16px rgba(0, 0, 0, 0.05)',
    );
  });

  it('제목 h2·h3 크기와 굵기', () => {
    expect(eduhubTheme.headings?.fontWeight).toBe('700');
    expect(eduhubTheme.headings?.sizes?.h2).toMatchObject({ fontSize: '28px', lineHeight: '36px' });
    expect(eduhubTheme.headings?.sizes?.h3).toMatchObject({ fontSize: '20px', lineHeight: '28px' });
  });

  it('컴포넌트 기본값이 시안과 같다', () => {
    const c = eduhubTheme.components;
    expect(c?.Badge?.defaultProps).toMatchObject({ variant: 'light', size: 'sm', radius: 'sm' });
    expect(c?.Card?.defaultProps).toMatchObject({
      withBorder: true,
      radius: 'lg',
      padding: 20,
      shadow: 'sm',
    });
    expect(c?.Paper?.defaultProps).toMatchObject({ radius: 'lg' });
    expect(c?.Button?.defaultProps).toMatchObject({ size: 'sm' });
    expect(c?.Table?.defaultProps).toMatchObject({
      verticalSpacing: 'sm',
      horizontalSpacing: 'md',
    });
  });

  it('Badge는 기본으로 light variant로 렌더된다', () => {
    renderWithProviders(<Badge>확정</Badge>);
    expect(screen.getByText('확정').closest('.mantine-Badge-root')).toHaveAttribute(
      'data-variant',
      'light',
    );
  });

  it('light/dark 별로 surface-raised와 표지 변수를 낸다', () => {
    const vars = eduhubCssVariablesResolver({} as never);
    expect(vars.light['--eduhub-surface-raised']).toBe('#FFFFFF');
    expect(vars.dark['--eduhub-surface-raised']).toBe('#2E2E2E');
    expect(vars.light['--eduhub-cover-dev-a']).toBe('#EDF2FF');
    expect(vars.dark['--eduhub-cover-common-b']).toBe('#36321A');
    expect(Object.keys(vars.dark).sort()).toEqual(Object.keys(vars.light).sort());
  });
});
