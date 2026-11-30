// 상태 라벨·색의 단일 정의 (설계 UI-design-system 2.1). 두 remote가 모두 이 표를 쓴다 (NFR-07).
// 색은 Mantine 색 이름. 화면 코드에 hex를 쓰지 않는다.

export const COURSE_STATUS_LABEL: Record<string, string> = {
  OPEN: '운영 중',
  CLOSED: '종료',
};
export const COURSE_STATUS_COLOR: Record<string, string> = {
  OPEN: 'teal',
  CLOSED: 'gray',
};

export const SESSION_STATUS_LABEL: Record<string, string> = {
  RECRUITING: '모집 중',
  CLOSED: '모집 마감',
  COMPLETED: '교육 완료',
};
export const SESSION_STATUS_COLOR: Record<string, string> = {
  RECRUITING: 'indigo',
  CLOSED: 'gray',
  COMPLETED: 'grape', // dark는 다크 모드에서 안 보인다
};

// WAITING의 라벨은 순번이 붙으므로 화면에서 waitingLabel(n)을 쓴다. 여기 값은 순번을 모를 때의 기본 문구.
export const ENROLLMENT_STATUS_LABEL: Record<string, string> = {
  CONFIRMED: '확정',
  WAITING: '대기',
  CANCELLED: '취소',
  COMPLETED: '수료',
  NOT_COMPLETED: '미수료',
};
export const ENROLLMENT_STATUS_COLOR: Record<string, string> = {
  CONFIRMED: 'teal',
  WAITING: 'yellow',
  CANCELLED: 'gray',
  COMPLETED: 'indigo',
  NOT_COMPLETED: 'red',
};

/** 대기 순번 문구. 예: 3 → "대기 3번" */
export function waitingLabel(position: number): string {
  return `대기 ${position}번`;
}

// 남은 자리가 정원의 이 비율 이하면 "마감 임박".
const LOW_SEATS_RATIO = 0.2;

function isLowRatio(remaining: number, capacity?: number | null): boolean {
  if (!capacity || capacity <= 0) return false;
  return remaining / capacity <= LOW_SEATS_RATIO;
}

/**
 * 남은 자리 색: 0 red, 정원의 20% 이하 orange, 그 외 teal.
 * 남은 자리를 모르면 gray, 정원을 모르면(0·없음) 0이 아닌 한 teal.
 */
export function seatColor(remaining?: number | null, capacity?: number | null): string {
  if (remaining === undefined || remaining === null) return 'gray';
  if (remaining <= 0) return 'red';
  return isLowRatio(remaining, capacity) ? 'orange' : 'teal';
}

/** "마감 임박" 표시 여부: 모집 중이고 남은 자리가 1 이상 정원의 20% 이하일 때만. */
export function isSeatsLow(
  remaining?: number | null,
  capacity?: number | null,
  status?: string,
): boolean {
  if (status !== 'RECRUITING') return false;
  if (remaining === undefined || remaining === null || remaining <= 0) return false;
  return isLowRatio(remaining, capacity);
}

const CATEGORY_COLOR: Record<string, string> = {
  개발: 'indigo',
  데이터: 'cyan',
  리더십: 'grape',
  직무공통: 'orange',
};

/** 분류 색. 목록에 없거나 비어 있으면 gray. */
export function categoryColor(category?: string | null): string {
  return (category && CATEGORY_COLOR[category]) || 'gray';
}
