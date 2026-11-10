/** Recursos y respuestas JSON de PokéAPI. Las medidas originales son dm y hg. */
export interface NamedApiResource {
  name: string;
  url: string;
}

export interface ApiResourceList {
  count: number;
  next: string | null;
  previous: string | null;
  results: NamedApiResource[];
}

export interface Pokemon {
  moves?: { move: NamedApiResource; version_group_details: { level_learned_at: number; version_group: NamedApiResource; move_learn_method: NamedApiResource }[] }[];
  species?: NamedApiResource;
  id: number;
  name: string;
  height: number;
  weight: number;
  sprites: {
    front_default: string | null;
    front_shiny?: string | null;
    other?: { 'official-artwork'?: { front_default: string | null; front_shiny?: string | null } };
  };
  types: { slot: number; type: NamedApiResource }[];
  abilities: { is_hidden: boolean; slot: number; ability: NamedApiResource }[];
  stats: { base_stat: number; effort: number; stat: NamedApiResource }[];
}

/** Solo los campos necesarios para tarjetas y persistencia del equipo. */
export interface PokemonSummary {
  id: number;
  name: string;
  image: string;
  types: string[];
}

export interface PokemonPage {
  items: PokemonSummary[];
  total: number;
}

export function toSummary(pokemon: Pokemon): PokemonSummary {
  return {
    id: pokemon.id,
    name: pokemon.name,
    image: pokemon.sprites.other?.['official-artwork']?.front_default
      || pokemon.sprites.front_default || 'assets/pokemon-placeholder.svg',
    types: [...pokemon.types].sort((a, b) => a.slot - b.slot).map((entry) => entry.type.name),
  };
}
