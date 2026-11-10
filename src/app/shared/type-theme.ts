// Presentación únicamente: la lista de tipos siempre viene de PokéAPI.
const themes: Record<string, [string, string, string]> = {
  normal: ['Normal', '#626b79', '#eef0f3'], fire: ['Fuego', '#b94316', '#fff0e6'],
  water: ['Agua', '#2465b5', '#e9f3ff'], grass: ['Planta', '#267844', '#eaf7ec'],
  electric: ['Eléctrico', '#866300', '#fff8d9'], ice: ['Hielo', '#247985', '#e8fafb'],
  fighting: ['Lucha', '#b0384c', '#fcecf0'], poison: ['Veneno', '#8c459d', '#f5eafb'],
  ground: ['Tierra', '#8c6233', '#f8efe4'], flying: ['Volador', '#5b65a5', '#eef0ff'],
  psychic: ['Psíquico', '#b43a70', '#ffedf5'], bug: ['Bicho', '#617824', '#f3f7e4'],
  rock: ['Roca', '#806d37', '#f5f1e6'], ghost: ['Fantasma', '#62508d', '#f0ebfa'],
  dragon: ['Dragón', '#6544bc', '#efeaff'], dark: ['Siniestro', '#4c5361', '#eceef2'],
  steel: ['Acero', '#4e727b', '#eaf2f4'], fairy: ['Hada', '#a04787', '#fceefa'],
  stellar: ['Astral', '#436b94', '#eef4fb'], unknown: ['Desconocido', 'var(--app-muted)', 'var(--app-soft)'],
  shadow: ['Oscuro (especial)', '#4c5361', '#eceef2'],
};
export const typeLabel = (name: string): string => themes[name]?.[0] ?? name;
export const typeColor = (name: string): string => themes[name]?.[1] ?? 'var(--app-muted)';
export const typeTint = (name: string): string => themes[name]?.[2] ?? 'var(--app-soft)';
export const displayName = (name: string): string => name.replaceAll('-', ' ');
export const dexNumber = (id: number): string => `#${String(id).padStart(4, '0')}`;
