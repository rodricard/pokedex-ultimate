import { NamedApiResource } from './pokemon.model';

export interface PokemonType {
  id: number;
  name: string;
  pokemon: { slot: number; pokemon: NamedApiResource }[];
}
