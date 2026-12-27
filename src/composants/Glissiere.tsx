// Curseur à faire glisser. La partie déjà parcourue est colorée, sur Mac comme sur iPhone.
import type { CSSProperties } from 'react';

interface Props {
  id: string;
  min: number;
  max: number;
  pas?: number;
  valeur: number;
  surChangement: (v: number) => void;
}

export const Glissiere = ({ id, min, max, pas = 1, valeur, surChangement }: Props) => (
  <input
    id={id}
    type="range"
    className="glissiere"
    min={min}
    max={max}
    step={pas}
    value={valeur}
    style={{ '--part': (valeur - min) / (max - min) } as CSSProperties}
    onChange={(e) => surChangement(Number(e.target.value))}
  />
);
