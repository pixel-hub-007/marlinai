const trimTrailingSlash = (value) => value.replace(/\/+$/, '');

// Dynamically resolve backend URL based on current runtime host.
// This allows localhost-based env values to work from other LAN devices.
const getBackendURL = () => {
  const envURL = process.env.REACT_APP_BACKEND_URL?.trim();

  if (envURL) {
    try {
      const parsed = new URL(envURL);
      const isLocal =
        parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';

      if (isLocal && typeof window !== 'undefined') {
        const port = parsed.port ? `:${parsed.port}` : '';
        return `${parsed.protocol}//${window.location.hostname}${port}`;
      }

      return trimTrailingSlash(parsed.toString());
    } catch (error) {
      return trimTrailingSlash(envURL);
    }
  }

  // No backend URL configured - use relative URLs so the dev server proxy handles routing.
  // This means only port 3000 needs to be forwarded (e.g. via VS Code port forwarding).
  return '';
};

export const BACKEND_URL = trimTrailingSlash(getBackendURL());
export const API = `${BACKEND_URL}/api`;
