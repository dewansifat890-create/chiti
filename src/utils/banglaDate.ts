// Converts Gregorian date input (e.g., 20.12.2026, 20/12/2026, 2026-12-20, or Bengali digits)
// into formatted Bengali Gregorian text AND approximate/revised Bengali calendar date (Bangabda).

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

const BN_GREGORIAN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const BN_MONTH_NAMES = [
  'বৈশাখ',
  'জ্যৈষ্ঠ',
  'আষাঢ়',
  'শ্রাবণ',
  'ভাদ্র',
  'আশ্বিন',
  'কার্তিক',
  'অগ্রহায়ণ',
  'পৌষ',
  'মাঘ',
  'ফাল্গুন',
  'চৈত্র',
];

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function toEnglishDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => {
    const idx = BN_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export interface ParsedDateResult {
  englishDateFormatted: string;
  banglaDateFormatted: string;
  banglaCalendarFormatted: string;
  valid: boolean;
}

// Revised Bangladesh Bangla Academy calendar conversion
export function convertToBanglaCalendar(day: number, month1Based: number, year: number): string {
  const monthDays = [
    31, // বৈশাখ
    31, // জ্যৈষ্ঠ
    31, // আষাঢ়
    31, // শ্রাবণ
    31, // ভাদ্র
    31, // আশ্বিন
    30, // কার্তিক
    30, // অগ্রহায়ণ
    30, // পৌষ
    30, // মাঘ
    isLeapYear(year) ? 30 : 29, // ফাল্গুন (adjusted for leap year)
    30, // চৈত্র
  ];

  // Pahela Baishakh is April 14 in revised calendar
  const targetUtc = Date.UTC(year, month1Based - 1, day);
  let startYear = year;
  let baishakhStartUtc = Date.UTC(year, 3, 14); // April 14

  if (targetUtc < baishakhStartUtc) {
    startYear = year - 1;
    baishakhStartUtc = Date.UTC(startYear, 3, 14);
  }

  // Adjust Falgun length for the Gregorian year containing February of that Bangabda
  monthDays[10] = isLeapYear(startYear + 1) ? 30 : 29;

  const banglaYear = startYear - 593;
  let diffDays = Math.floor((targetUtc - baishakhStartUtc) / 86400000);

  let monthIdx = 0;
  while (monthIdx < 11 && diffDays >= monthDays[monthIdx]) {
    diffDays -= monthDays[monthIdx];
    monthIdx += 1;
  }

  const banglaDay = diffDays + 1;
  return `${toBanglaDigits(banglaDay)} ${BN_MONTH_NAMES[monthIdx]} ${toBanglaDigits(banglaYear)}`;
}

export function parseAndConvertDate(rawInput: string): ParsedDateResult | null {
  const cleaned = toEnglishDigits(rawInput).trim();
  if (!cleaned) return null;

  let day = 0;
  let month = 0;
  let year = 0;

  // Match DD.MM.YYYY, DD/MM/YYYY, DD-MM-YYYY
  const dmy = cleaned.match(/^(\d{1,2})[./\-\s]+(\d{1,2})[./\-\s]+(\d{4})$/);
  // Match YYYY-MM-DD, YYYY.MM.DD, YYYY/MM/DD
  const ymd = cleaned.match(/^(\d{4})[./\-\s]+(\d{1,2})[./\-\s]+(\d{1,2})$/);

  if (dmy) {
    day = Number(dmy[1]);
    month = Number(dmy[2]);
    year = Number(dmy[3]);
  } else if (ymd) {
    year = Number(ymd[1]);
    month = Number(ymd[2]);
    day = Number(ymd[3]);
  } else {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2200) {
    return null;
  }

  const testDate = new Date(Date.UTC(year, month - 1, day));
  if (
    testDate.getUTCFullYear() !== year ||
    testDate.getUTCMonth() !== month - 1 ||
    testDate.getUTCDate() !== day
  ) {
    return null;
  }

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');

  return {
    valid: true,
    englishDateFormatted: `${dd}.${mm}.${year}`,
    banglaDateFormatted: `${toBanglaDigits(day)} ${BN_GREGORIAN_MONTHS[month - 1]} ${toBanglaDigits(year)}`,
    banglaCalendarFormatted: convertToBanglaCalendar(day, month, year),
  };
}
