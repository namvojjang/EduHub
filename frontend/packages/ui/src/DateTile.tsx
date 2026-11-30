import { Box, Text } from '@mantine/core';

interface DateTileProps {
  /** ISO 날짜·일시. 예: "2026-12-01T09:00:00" (formatDateTime처럼 문자열로 읽어 시간대 변환이 없다) */
  date: string;
}

// 회차 행·다가오는 회차 목록의 날짜 타일(52x56): 월 + 일.
export function DateTile({ date }: DateTileProps) {
  const month = Number(date.slice(5, 7));
  const dayText = date.slice(8, 10);
  const day = Number(dayText);
  const valid = month >= 1 && month <= 12 && day >= 1 && day <= 31;

  return (
    <Box
      role="img"
      aria-label={valid ? `${month}월 ${day}일` : '날짜 없음'}
      w={52}
      h={56}
      bg="var(--mantine-color-indigo-light)"
      c="var(--mantine-color-indigo-light-color)"
      style={{
        borderRadius: 'var(--mantine-radius-md)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Text aria-hidden fz={11} fw={600} lh={1.2} c="inherit">
        {valid ? `${month}월` : '–'}
      </Text>
      <Text
        aria-hidden
        fz={20}
        fw={700}
        lh={1.2}
        c="inherit"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {valid ? dayText : ''}
      </Text>
    </Box>
  );
}
