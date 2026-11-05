import { NamedApiResource } from './pokemon.model';

export interface PokemonGeneration {
  id: number;
  name: string;
  pokemon_species: NamedApiResource[];
}

export interface PokemonSpecies {
  varieties: { is_default: boolean; pokemon: NamedApiResource }[];
}
