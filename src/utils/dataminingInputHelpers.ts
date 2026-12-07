export type FamilyRelationField =
  | 'Support_Own_Family'
  | 'Support_InLaw_Family'
  | 'Support_Distant_Family';

export interface DependentsQuotaState {
  Dependents_Count?: number;
  Support_Own_Family?: number;
  Support_InLaw_Family?: number;
  Support_Distant_Family?: number;
}

/**
 * Format integers or numeric strings using Indonesian dot thousand separators (e.g., 1000000 -> "1.000.000").
 */
export function formatThousandDigits(
  val: number | string | undefined | null,
  allowEmpty = false
): string {
  const rawStr = typeof val === 'number' ? String(Math.round(val)) : String(val ?? '');
  const digits = rawStr.replace(/\D/g, '');
  if (!digits) return allowEmpty ? '' : '0';
  return digits.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Parse and optionally clamp raw user input into canonical digit string and numeric value.
 */
export function parseThousandDigitsInput(
  raw: string,
  min = 0,
  max?: number
): { digits: string; numericVal: number } {
  let digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (digits !== '' && max !== undefined) {
    digits = String(Math.min(max, Number(digits)));
  }
  const numericVal = digits === '' ? 0 : Math.max(min, Number(digits));
  return { digits, numericVal };
}

/**
 * Update Dependents_Count and trim excess checked family-relation checkboxes so active types <= Dependents_Count.
 */
export function applyDependentsCountQuota<T extends DependentsQuotaState>(
  prev: T,
  rawCount: number
): T & Required<DependentsQuotaState> {
  const count = Math.max(0, Math.floor(Number(rawCount) || 0));
  let own = Number(prev.Support_Own_Family ?? 0) > 0 ? 1 : 0;
  let inlaw = Number(prev.Support_InLaw_Family ?? 0) > 0 ? 1 : 0;
  let dist = Number(prev.Support_Distant_Family ?? 0) > 0 ? 1 : 0;

  if (count === 0) {
    own = 0;
    inlaw = 0;
    dist = 0;
  } else if (own + inlaw + dist > count) {
    let rem = count;
    own = own && rem > 0 ? (rem--, 1) : 0;
    inlaw = inlaw && rem > 0 ? (rem--, 1) : 0;
    dist = dist && rem > 0 ? (rem--, 1) : 0;
  }

  return {
    ...prev,
    Dependents_Count: count,
    Support_Own_Family: own,
    Support_InLaw_Family: inlaw,
    Support_Distant_Family: dist,
  };
}

/**
 * Toggle a single family-relation checkbox while enforcing smart quota <= Dependents_Count.
 * If Dependents_Count is 0 when checking a box, automatically bumps Dependents_Count to 1.
 */
export function toggleFamilyRelationQuota<T extends DependentsQuotaState>(
  prev: T,
  field: FamilyRelationField
): T {
  const depCount = Math.max(0, Math.floor(Number(prev.Dependents_Count) || 0));
  const isChecked = Number(prev[field] ?? 0) > 0;
  if (isChecked) {
    return { ...prev, [field]: 0 };
  }

  const own = Number(prev.Support_Own_Family ?? 0) > 0 ? 1 : 0;
  const inlaw = Number(prev.Support_InLaw_Family ?? 0) > 0 ? 1 : 0;
  const dist = Number(prev.Support_Distant_Family ?? 0) > 0 ? 1 : 0;
  const activeCount = own + inlaw + dist;

  if (depCount === 0) {
    return { ...prev, Dependents_Count: 1, [field]: 1 };
  }
  if (activeCount >= depCount) {
    return prev;
  }
  return { ...prev, [field]: 1 };
}

/**
 * Censor a person's or tenant's name completely using block characters ("█████ ████")
 * so zero characters or initials remain readable in DOM text, even without CSS blur.
 */
export function maskAndBlurName(rawName: string | undefined | null): string {
  const cleaned = String(rawName ?? '').trim();
  if (!cleaned) return '██████ ██████';
  return cleaned
    .split(/\s+/)
    .map((word) => '█'.repeat(Math.min(8, Math.max(4, word.length))))
    .join(' ');
}

/**
 * Fully censor an email address ("•••••@••••.███") for public/anonymized display.
 */
export function maskEmail(rawEmail: string | undefined | null): string {
  const cleaned = String(rawEmail ?? '').trim();
  if (!cleaned || cleaned === '-') return '-';
  if (!cleaned.includes('@')) return '••••••••';
  return '•••••@••••.███';
}

const TESTER_ACCOUNT_PATTERN =
  /\b(test|tester|referral|referrer|pembeli|antiabuse|google user|ref|buy)\b/i;

/**
 * Separate operational records cleanly into 3 buckets:
 * 1) realTenants: verified production tenants (is_real_verified === true)
 * 2) dummyTenants: clean fictional demo profiles from demo_db.json (excluding test/QA accounts)
 * 3) testerTenants: QA/test/referral/Google test accounts for the blurred Tester page
 */
export function splitRealVsDummyTenants<
  T extends { is_real_verified?: boolean; name?: string; email?: string; db_source?: string }
>(
  records: readonly T[] | undefined | null
): { realTenants: T[]; dummyTenants: T[]; testerTenants: T[] } {
  const realTenants: T[] = [];
  const dummyTenants: T[] = [];
  const testerTenants: T[] = [];
  for (const rec of records ?? []) {
    if (rec.is_real_verified === true) {
      realTenants.push(rec);
    } else if (
      TESTER_ACCOUNT_PATTERN.test(rec.name ?? '') ||
      TESTER_ACCOUNT_PATTERN.test(rec.email ?? '') ||
      (rec.email ?? '').endsWith('@example.com')
    ) {
      testerTenants.push(rec);
    } else {
      dummyTenants.push(rec);
    }
  }
  return { realTenants, dummyTenants, testerTenants };
}
