// API Configuration helper for flexible backend connection (Local, Cloud, or Custom)

export function getApiBaseUrl(): string {
  const customUrl = localStorage.getItem('radionova_api_url');
  if (customUrl) {
    return customUrl.replace(/\/$/, '');
  }
  const envUrl = (import.meta as any).env?.VITE_API_URL;
  if (envUrl) {
    return envUrl.replace(/\/$/, '');
  }
  return '';
}

export function getApiUrl(endpoint: string): string {
  const base = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return base ? `${base}${cleanEndpoint}` : cleanEndpoint;
}

export function setApiBaseUrl(url: string) {
  if (!url || url.trim() === '') {
    localStorage.removeItem('radionova_api_url');
  } else {
    localStorage.setItem('radionova_api_url', url.trim().replace(/\/$/, ''));
  }
}
