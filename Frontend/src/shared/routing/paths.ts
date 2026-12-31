type Search = Record<string, string | undefined>;

const withSearch = (path: string, search: Search = {}) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search))
    if (value) params.set(key, value);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
};

// Patterns for the router. Nothing else in the app may contain a path.
export const routes = {
  home: '/',
  activity: '/activity',
  month: '/month',
  savings: '/savings',
  settings: '/settings',
  settingsAccounts: '/settings/accounts',
  settingsCategories: '/settings/categories',
  signIn: '/sign-in',
} as const;

// Links for pages and components.
export const paths = {
  home: (search?: { month?: string; day?: string }) =>
    withSearch(routes.home, search),
  activity: (search?: {
    type?: string;
    category?: string;
    month?: string;
    q?: string;
  }) => withSearch(routes.activity, search),
  month: (search?: { month?: string }) => withSearch(routes.month, search),
  savings: () => routes.savings,
  settings: () => routes.settings,
  settingsAccounts: () => routes.settingsAccounts,
  settingsCategories: () => routes.settingsCategories,
  signIn: (search?: { returnTo?: string }) => withSearch(routes.signIn, search),
};
