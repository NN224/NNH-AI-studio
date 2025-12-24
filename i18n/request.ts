import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async () => {
  // حالياً سنثبت اللغة على الإنجليزية
  const locale = 'en';

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default
  };
});