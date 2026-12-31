import type { components } from '../src/shared/api/schema.d.ts';

type Schemas = components['schemas'];
type Account = Schemas['Account'];
type Category = Schemas['Category'];
type Transaction = Schemas['Transaction'];
type User = Schemas['User'];

/** The day it is in the design. Tests set the clock to it. */
export const TODAY = '2026-12-30';

export const user: User = {
  id: '01990000-0000-7000-8000-000000000001',
  email: 'maria@example.com',
  displayName: 'Maria Petrova',
  baseCurrency: 'EUR',
  language: 'en',
  theme: 'light',
};

const idOf = (group: number, index: number) =>
  `01990000-0000-7000-800${group}-${String(index).padStart(12, '0')}`;

export const accounts: Account[] = [
  {
    id: idOf(1, 1),
    name: 'Bank card',
    type: 'bank',
    currency: 'EUR',
    balanceMinor: 184_250,
    archived: false,
  },
  {
    id: idOf(1, 2),
    name: 'Cash',
    type: 'cash',
    currency: 'EUR',
    balanceMinor: 6_500,
    archived: false,
  },
];

const defaults: [
  NonNullable<Category['defaultKey']>,
  string,
  Category['icon'],
  Category['kind'],
][] = [
  ['salary', 'Salary', 'briefcase', 'income'],
  ['gift', 'Gift', 'gift', 'income'],
  ['other_income', 'Other income', 'coins', 'income'],
  ['groceries', 'Groceries', 'basket', 'expense'],
  ['eating_out', 'Eating out', 'cup', 'expense'],
  ['transport', 'Transport', 'bus', 'expense'],
  ['home_and_bills', 'Home and bills', 'house', 'expense'],
  ['shopping', 'Shopping', 'bag', 'expense'],
  ['health', 'Health', 'heart', 'expense'],
];

export const categories: Category[] = defaults.map(
  ([defaultKey, name, icon, kind], index) => ({
    id: idOf(2, index + 1),
    name,
    defaultKey,
    icon,
    kind,
    parentId: null,
    archived: false,
  }),
);

type Seed = [
  day: string,
  note: string | null,
  category: NonNullable<Category['defaultKey']>,
  amountMinor: number,
  more?: Partial<Transaction>,
];

const cash = { accountId: idOf(1, 2) };

// The same days and amounts as in the design.
const seeds: Seed[] = [
  ['2026-11-01', 'Supermarket', 'groceries', -4370],
  ['2026-11-03', 'Lunch', 'eating_out', -980],
  ['2026-11-05', 'Fuel', 'transport', -4590],
  ['2026-11-07', 'Supermarket', 'groceries', -5825],
  ['2026-11-08', 'Pizza', 'eating_out', -2400],
  ['2026-11-11', 'Internet and phone', 'home_and_bills', -7100],
  ['2026-11-14', 'Supermarket', 'groceries', -3960],
  ['2026-11-15', 'Electricity', 'home_and_bills', -11_850],
  ['2026-11-17', 'Pharmacy', 'health', -1680],
  ['2026-11-20', 'Jacket', 'shopping', -8900],
  ['2026-11-21', 'Supermarket', 'groceries', -6215],
  ['2026-11-24', 'Lunch', 'eating_out', -1120],
  ['2026-11-27', 'Headphones', 'shopping', -5900],
  ['2026-11-28', 'Supermarket', 'groceries', -4740],
  ['2026-11-29', 'Dinner for two', 'eating_out', -4300],
  ['2026-12-01', 'Supermarket', 'groceries', -1820],
  ['2026-12-02', 'Fuel', 'transport', -4210],
  ['2026-12-03', 'Lunch', 'eating_out', -980],
  ['2026-12-05', 'Winter boots', 'shopping', -9600],
  ['2026-12-06', 'Supermarket', 'groceries', -5430],
  ['2026-12-07', 'Pharmacy', 'health', -1240],
  ['2026-12-08', 'Pizza', 'eating_out', -2750],
  ['2026-12-09', 'Coffee and a pastry', 'eating_out', -620],
  ['2026-12-10', 'Supermarket', 'groceries', -3890],
  ['2026-12-11', 'Internet and phone', 'home_and_bills', -7100],
  ['2026-12-13', 'Supermarket', 'groceries', -4460],
  ['2026-12-14', 'Taxi', 'transport', -1530],
  ['2026-12-15', 'Electricity', 'home_and_bills', -14_200],
  ['2026-12-16', 'Lunch', 'eating_out', -840],
  ['2026-12-17', 'Supermarket', 'groceries', -3370],
  ['2026-12-18', 'Haircut', 'health', -2290],
  ['2026-12-19', 'Presents', 'shopping', -8850],
  ['2026-12-20', 'Supermarket', 'groceries', -6120],
  ['2026-12-21', 'Lunch', 'eating_out', -1160],
  ['2026-12-22', 'Fuel', 'transport', -4780],
  ['2026-12-23', 'Presents', 'shopping', -6400],
  ['2026-12-23', 'Supermarket', 'groceries', -4030],
  ['2026-12-24', 'Supermarket', 'groceries', -7640],
  ['2026-12-26', 'Taxi', 'transport', -1950],
  ['2026-12-27', 'Gloves', 'shopping', -1800],
  ['2026-12-27', 'Dinner for two', 'eating_out', -4600],
  ['2026-12-28', 'Pharmacy', 'health', -1240],
  ['2026-12-28', 'Supermarket', 'groceries', -3125],
  ['2026-12-28', null, 'salary', 210_000],
  ['2026-12-29', 'Coffee', 'eating_out', -260, cash],
  [
    '2026-12-29',
    'Phone case',
    'shopping',
    -1205,
    { original: { amountMinor: -1400, currency: 'USD' } },
  ],
  ['2026-12-29', 'Train tickets', 'transport', -4800],
  ['2026-12-30', 'Coffee', 'eating_out', -260, cash],
  ['2026-12-30', 'Lunch', 'eating_out', -980],
  ['2026-12-30', 'Supermarket', 'groceries', -2340],
];

const categoryId = (key: Category['defaultKey']) =>
  categories.find(({ defaultKey }) => defaultKey === key)?.id ?? null;

export const transactions: Transaction[] = seeds.map(
  ([occurredOn, note, key, amountMinor, more], index) => ({
    id: idOf(3, index + 1),
    accountId: idOf(1, 1),
    categoryId: categoryId(key),
    transferId: null,
    kind: amountMinor > 0 ? 'income' : 'expense',
    amountMinor,
    currency: 'EUR',
    occurredOn,
    note,
    original: null,
    ...more,
  }),
);

export interface FakeRequest {
  method: string;
  /** With the query string. */
  url: string;
  body?: unknown;
}

export interface FakeResponse {
  status: number;
  body?: unknown;
}

interface FakeData {
  user?: Partial<User>;
  accounts?: Account[];
  categories?: Category[];
  transactions?: Transaction[];
}

/**
 * The backend in memory, for the component tests and Playwright. It keeps what is
 * added and changed, but checks nothing: the backend has its own tests.
 */
export function createFakeApi(data: FakeData = {}) {
  const db = {
    user: { ...user, ...data.user },
    accounts: [...(data.accounts ?? accounts)],
    categories: [...(data.categories ?? categories)],
    transactions: [...(data.transactions ?? transactions)],
    isSignedIn: true,
  };
  const requests: FakeRequest[] = [];
  let lastId = 0;
  const newId = () => idOf(9, ++lastId);

  const ok = (body: unknown, status = 200): FakeResponse => ({ status, body });
  const failed = (status: number, code: string): FakeResponse => ({
    status,
    body: { code, message: `Developer text: ${code}` },
  });

  /** Changes one item of a list, as PATCH does. */
  const change = <Item extends { id: string }>(
    items: Item[],
    id: string,
    changes: object,
  ): FakeResponse => {
    const index = items.findIndex((item) => item.id === id);
    const item = items[index];
    if (!item) return failed(404, 'not_found');
    const changed = { ...item, ...changes };
    items[index] = changed;
    return ok(changed);
  };

  const list = (query: URLSearchParams): FakeResponse => {
    const [from, to, kind, search] = ['from', 'to', 'kind', 'search'].map(
      (name) => query.get(name),
    );
    const inCategories = query.getAll('searchCategoryId');
    const start = Number(query.get('cursor') ?? 0);
    const limit = Number(query.get('limit') ?? 50);
    const found = db.transactions
      .filter(
        (item) =>
          (!from || item.occurredOn >= from) &&
          (!to || item.occurredOn <= to) &&
          (!kind || item.kind === kind) &&
          (!search ||
            item.note?.toLowerCase().includes(search.toLowerCase()) ||
            inCategories.includes(item.categoryId ?? '')),
      )
      .toSorted(
        (a, b) =>
          b.occurredOn.localeCompare(a.occurredOn) || b.id.localeCompare(a.id),
      );
    const end = start + limit;
    return ok({
      items: found.slice(start, end),
      nextCursor: end < found.length ? String(end) : null,
    });
  };

  const dailyTotals = (month: string): FakeResponse => {
    const days = new Map<string, number>();
    for (const { kind, occurredOn, amountMinor } of db.transactions) {
      if (kind !== 'expense' || !occurredOn.startsWith(month)) continue;
      days.set(occurredOn, (days.get(occurredOn) ?? 0) - amountMinor);
    }
    const items = [...days]
      .map(([day, spentMinor]) => ({ day, spentMinor }))
      .toSorted((a, b) => a.day.localeCompare(b.day));
    return ok({
      currency: db.user.baseCurrency,
      month,
      totalMinor: items.reduce((sum, { spentMinor }) => sum + spentMinor, 0),
      items,
    });
  };

  const frequent = (): FakeResponse => {
    const items = [
      ['Coffee', 'eating_out', -260],
      ['Lunch', 'eating_out', -980],
      ['Fuel', 'transport', -4500],
    ] as const;
    const [account] = db.accounts;
    return ok({
      items:
        account && db.transactions.length > 0
          ? items.map(([note, key, amountMinor]) => ({
              accountId: account.id,
              categoryId: categoryId(key),
              amountMinor,
              currency: 'EUR',
              note,
            }))
          : [],
    });
  };

  const create = (path: string, body: object): FakeResponse => {
    const id = newId();
    if (path === 'accounts') {
      const { openingBalance, ...fields } = body as Schemas['CreateAccount'];
      const account: Account = {
        ...fields,
        id,
        balanceMinor: openingBalance?.amountMinor ?? 0,
        archived: false,
      };
      db.accounts.push(account);
      return ok(account, 201);
    }
    if (path === 'categories') {
      const category: Category = {
        icon: 'tag',
        parentId: null,
        ...(body as Schemas['CreateCategory']),
        id,
        defaultKey: null,
        archived: false,
      };
      db.categories.push(category);
      return ok(category, 201);
    }
    const fields = body as Schemas['CreateTransaction'];
    const transaction: Transaction = {
      note: null,
      original: null,
      transferId: null,
      ...fields,
      id,
      currency:
        db.accounts.find((account) => account.id === fields.accountId)
          ?.currency ?? 'EUR',
    };
    db.transactions.push(transaction);
    return ok(transaction, 201);
  };

  const answer = ({ method, url, body = {} }: FakeRequest): FakeResponse => {
    const { pathname, searchParams } = new URL(url, 'http://localhost');
    const [path = '', id = ''] = pathname.replace('/api/v1/', '').split('/');
    const call = `${method} ${path}${id && `/${id}`}`;
    if (call === 'POST auth/logout') {
      db.isSignedIn = false;
      return { status: 204 };
    }
    if (!db.isSignedIn) return failed(401, 'unauthenticated');
    switch (call) {
      case 'GET auth/me':
        return ok(db.user);
      case 'PATCH users/me':
        Object.assign(db.user, body);
        return ok(db.user);
      case 'GET currencies':
        return ok({
          items: [
            { code: 'EUR', name: 'Euro', minorUnit: 2 },
            { code: 'JPY', name: 'Japanese yen', minorUnit: 0 },
            { code: 'USD', name: 'US dollar', minorUnit: 2 },
          ],
        });
      case 'GET accounts':
        return ok({ items: db.accounts });
      case 'GET categories':
        return ok({ items: db.categories });
      case 'GET transactions':
        return list(searchParams);
      case 'GET transactions/daily-totals':
        return dailyTotals(searchParams.get('month') ?? '');
      case 'GET transactions/frequent':
        return frequent();
      case 'POST accounts':
      case 'POST categories':
      case 'POST transactions':
        return create(path, body as object);
    }
    if (method === 'PATCH' && path === 'accounts')
      return change(db.accounts, id, body as object);
    if (method === 'PATCH' && path === 'categories') {
      const changes = body as Schemas['UpdateCategory'];
      return change(db.categories, id, {
        ...changes,
        ...(changes.name && { defaultKey: null }),
      });
    }
    if (path === 'transactions') {
      const transaction = db.transactions.find((item) => item.id === id);
      if (!transaction) return failed(404, 'transaction_not_found');
      if (method === 'PATCH')
        return change(db.transactions, id, body as object);
      if (method === 'DELETE') {
        db.transactions.splice(db.transactions.indexOf(transaction), 1);
        return { status: 204 };
      }
      return ok(transaction);
    }
    return failed(404, `no_fake_for_${call}`);
  };

  return {
    /** What was added, changed and deleted, oldest first. */
    requests,
    handle(request: FakeRequest): FakeResponse {
      if (request.method !== 'GET') requests.push(request);
      return answer(request);
    },
  };
}

export type FakeApi = ReturnType<typeof createFakeApi>;
