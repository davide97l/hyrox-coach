const rawAdminAccounts = import.meta.env.VITE_ADMIN_ACCOUNTS as string | undefined;

type AdminLookup = {
  emails: Set<string>;
  phones: Set<string>;
};

const normalizeEmail = (value: string): string => value.trim().toLowerCase();
const normalizePhone = (value: string): string => value.replace(/\D+/g, '');

const parseAdminAccounts = (value: string | undefined): AdminLookup => {
  const emails = new Set<string>();
  const phones = new Set<string>();

  if (!value) {
    return { emails, phones };
  }

  value
    .split(/[\n,;]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .forEach((entry) => {
      if (entry.includes('@')) {
        emails.add(normalizeEmail(entry));
      } else {
        const digits = normalizePhone(entry);
        if (digits) {
          phones.add(digits);
        }
      }
    });

  return { emails, phones };
};

const adminLookup = parseAdminAccounts(rawAdminAccounts);

export const isAdminAccount = (args: { email?: string | null; phone?: string | null }): boolean => {
  const email = args.email ? normalizeEmail(args.email) : null;
  if (email && adminLookup.emails.has(email)) {
    return true;
  }

  const phone = args.phone ? normalizePhone(args.phone) : null;
  if (phone && adminLookup.phones.has(phone)) {
    return true;
  }

  return false;
};

export const hasAdminAccountsConfigured = (): boolean => {
  return adminLookup.emails.size > 0 || adminLookup.phones.size > 0;
};
