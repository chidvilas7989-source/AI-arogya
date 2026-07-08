import en from './en.json';
import hi from './hi.json';
import te from './te.json';

const translations: Record<string, any> = { en, hi, te };

export const translate = (path: string, lang: string = 'en'): string => {
  const dictionary = translations[lang] || translations['en'];
  const keys = path.split('.');
  
  let current = dictionary;
  for (const key of keys) {
    if (current && current[key] !== undefined) {
      current = current[key];
    } else {
      // Fallback to English
      let fb = translations['en'];
      for (const fbKey of keys) {
        if (fb && fb[fbKey] !== undefined) {
          fb = fb[fbKey];
        } else {
          return path;
        }
      }
      return typeof fb === 'string' ? fb : path;
    }
  }
  return typeof current === 'string' ? current : path;
};

export default translate;
