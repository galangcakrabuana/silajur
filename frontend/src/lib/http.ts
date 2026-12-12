// Global fetch patch: any 401 from the Laravel API invalidates the stored
// session and notifies the app, instead of leaving dashboards silently empty.
const globalWindow = window as typeof window & { __silajurFetchPatched?: boolean };

if (!globalWindow.__silajurFetchPatched) {
  globalWindow.__silajurFetchPatched = true;

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await originalFetch(input, init);

    if (response.status === 401) {
      let url = '';
      if (typeof input === 'string') url = input;
      else if (input instanceof URL) url = input.toString();
      else url = input.url;

      if (url.includes('/api/v1/')) {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }
    }

    return response;
  };
}

export {};
