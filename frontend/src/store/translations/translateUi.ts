import { uiCatalog } from './uiCatalog';
export function translateUi(language: string, english: string, turkish?: string, values: unknown[] = []): string {
 const text = uiCatalog[english]?.[language] ?? (language === 'tr' ? turkish ?? english : english);
 return text.replace(/\{(\d+)\}/g, (match, index) => Number(index) < values.length ? String(values[Number(index)]) : match);
}
