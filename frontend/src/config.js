// Same-origin deployment. For separately-hosted services, set VITE_API_BASE.
export const config = {
  USE_MOCK_API: false,
  API_BASE: import.meta.env.VITE_API_BASE || '',
  SAFETY_API_BASE: import.meta.env.VITE_API_BASE || '',
  ROI_API_BASE: import.meta.env.VITE_ROI_API_BASE || 'http://localhost:5000',
  API_KEYS: {
    OPENWEATHER_API_KEY: '',
    GEMINI_API_KEY: '',
  },
};
