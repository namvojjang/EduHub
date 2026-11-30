import type { SessionResponse } from '@eduhub/api-client';

export interface SessionSummary {
  count: number;
  /** 아직 시작 전인 회차 중 가장 빠른 시작 일시. 없으면 null. */
  earliestStartAt: string | null;
  /** 모집 중(RECRUITING)이고 시작 전인 회차의 남은 자리 합. 그런 회차가 없으면 null. */
  remainingTotal: number | null;
  /** 위와 같은 회차의 정원 합. 없으면 null. */
  capacityTotal: number | null;
  /** 가장 많이 쓰인 장소. 같으면 먼저 나온 것. 없으면 null. */
  mainPlace: string | null;
}

type SessionInput = Pick<
  SessionResponse,
  'startAt' | 'place' | 'capacity' | 'remainingSeats' | 'status'
>;

/**
 * 과정 상세·관리 요약 카드용 계산 (설계 4.2). 표시용 값이며 신청 가능 여부 판단에 쓰지 않는다(그 판단은 서버).
 * 시작 전 판정은 표시용: 브라우저 로컬 시각과 서버의 시간대 없는 시각("YYYY-MM-DDTHH:mm:ss")을 문자열로 비교한다(now보다 이후(>)만 시작 전).
 * 남은 자리·정원 합은 모집 중(RECRUITING)이고 시작 전인 회차만 센다(마감·완료 제외). 값이 없는 필드는 0으로 센다.
 */
export function summarizeSessions(
  sessions: SessionInput[] | undefined,
  now: Date = new Date(),
): SessionSummary {
  const list = sessions ?? [];
  const nowText = toLocalText(now);

  let earliest: string | null = null;
  let remainingTotal: number | null = null;
  let capacityTotal: number | null = null;
  const placeCount = new Map<string, number>();

  for (const s of list) {
    const beforeStart = Boolean(s.startAt && s.startAt > nowText);
    if (beforeStart && s.status === 'RECRUITING') {
      remainingTotal = (remainingTotal ?? 0) + (s.remainingSeats ?? 0);
      capacityTotal = (capacityTotal ?? 0) + (s.capacity ?? 0);
    }
    if (s.startAt && beforeStart && (earliest === null || s.startAt < earliest)) {
      earliest = s.startAt;
    }
    if (s.place) placeCount.set(s.place, (placeCount.get(s.place) ?? 0) + 1);
  }

  let mainPlace: string | null = null;
  let best = 0;
  placeCount.forEach((n, place) => {
    if (n > best) {
      best = n;
      mainPlace = place;
    }
  });

  return {
    count: list.length,
    earliestStartAt: earliest,
    remainingTotal,
    capacityTotal,
    mainPlace,
  };
}

function toLocalText(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** "2026-12-01T09:00:00" → "12월 1일 (화)". 읽을 수 없으면 "-". */
export function formatMonthDayWeekday(startAt?: string | null): string {
  if (!startAt) return '-';
  const year = Number(startAt.slice(0, 4));
  const month = Number(startAt.slice(5, 7));
  const day = Number(startAt.slice(8, 10));
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return '-';
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()];
  return `${month}월 ${day}일 (${weekday})`;
}

/** 시작 일시 오름차순 사본. startAt이 없는 회차는 맨 뒤(같으면 입력 순서 유지). */
export function sortSessionsByStart<T extends { startAt?: string }>(sessions: T[]): T[] {
  return sessions
    .map((session, index) => ({ session, index }))
    .sort((a, b) => {
      const x = a.session.startAt;
      const y = b.session.startAt;
      if (!x && !y) return a.index - b.index;
      if (!x) return 1;
      if (!y) return -1;
      return x < y ? -1 : x > y ? 1 : a.index - b.index;
    })
    .map((item) => item.session);
}
