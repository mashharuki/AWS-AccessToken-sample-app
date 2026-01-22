type ApiBaseUrlInput = {
  envValue?: string;
  windowOrigin?: string;
};

export const resolveApiBaseUrl = ({
  envValue,
  windowOrigin,
}: ApiBaseUrlInput): string => {
  if (envValue) {
    return envValue;
  }
  if (windowOrigin) {
    return windowOrigin;
  }
  return "http://localhost:3001";
};

export const resolveRouterBase = (baseUrl?: string): string => {
  if (!baseUrl || baseUrl === "./") {
    return "/";
  }
  return baseUrl.endsWith("/") ? baseUrl.slice(0, -1) || "/" : baseUrl;
};
