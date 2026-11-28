export interface KentSittingOption {
  label: string; // e.g. "Sep 2027"
  year: number;
  isoDate: string; // Second Thursday of September, e.g. "2027-09-09"
}

/**
 * Kent 11+ Test is traditionally held on the second Thursday of September.
 */
export function getSecondThursdayOfSeptember(year: number): string {
  // Sept 1 of that year
  const sept1 = new Date(Date.UTC(year, 8, 1));
  const dayOfWeek = sept1.getUTCDay(); // 0=Sun .. 4=Thu .. 6=Sat
  const daysToFirstThu = (4 - dayOfWeek + 7) % 7;
  const secondThuDay = 1 + daysToFirstThu + 7;
  return `${year}-09-${String(secondThuDay).padStart(2, '0')}`;
}

/**
 * Returns the next `count` upcoming September Kent Test sittings relative to `now`.
 */
export function getUpcomingKentSittings(count = 3, now = new Date()): KentSittingOption[] {
  const currentYear = now.getFullYear();
  const thisYearTest = new Date(`${getSecondThursdayOfSeptember(currentYear)}T23:59:59`);
  const startYear = now > thisYearTest ? currentYear + 1 : currentYear;

  const options: KentSittingOption[] = [];
  for (let i = 0; i < count; i++) {
    const year = startYear + i;
    options.push({
      label: `Sep ${year}`,
      year,
      isoDate: getSecondThursdayOfSeptember(year),
    });
  }
  return options;
}

export function getDefaultKentExamDate(now = new Date()): string {
  return getUpcomingKentSittings(1, now)[0].isoDate;
}

export function formatExamCountdown(
  isoDate?: string,
  now = new Date()
): { shortBadge: string; detail: string } {
  const targetIso = isoDate || getDefaultKentExamDate(now);
  const target = new Date(`${targetIso}T09:00:00`);
  if (Number.isNaN(target.getTime())) {
    return { shortBadge: 'Kent 11+ Prep', detail: 'Kent Test preparation' };
  }

  const monthYear = target.toLocaleDateString('en-GB', {
    month: 'short',
    year: 'numeric',
  });

  const diffMs = target.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return {
      shortBadge: `${monthYear} · Exam Ready`,
      detail: `Target date (${monthYear}) reached`,
    };
  }
  if (diffDays <= 14) {
    return {
      shortBadge: `${monthYear} · ${diffDays} ${diffDays === 1 ? 'day' : 'days'} left`,
      detail: `${diffDays} ${diffDays === 1 ? 'day' : 'days'} to Kent Test`,
    };
  }
  const weeks = Math.round(diffDays / 7);
  return {
    shortBadge: `${monthYear} · ${weeks} weeks left`,
    detail: `${weeks} weeks to Kent Test (${monthYear})`,
  };
}
