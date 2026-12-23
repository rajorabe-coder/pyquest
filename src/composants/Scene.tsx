// Dessine les formes d'un graphique à curseurs, en SVG. Toute la partie calcul est dans src/graphiques/.
import { useId, type ReactNode } from 'react';
import { ecrire, type Cadre, type Forme, type Point } from '../graphiques/types.ts';

const LARGEUR = 360;

/** Graduations rondes : 1, 2 ou 5 fois une puissance de dix, huit au plus. */
function graduations([de, a]: [number, number]): number[] {
  const ordre = 10 ** Math.floor(Math.log10((a - de) / 8));
  const pas = [1, 2, 5, 10].map((k) => k * ordre).find((p) => (a - de) / p <= 8)!;
  const premiere = Math.ceil(de / pas - 1e-9);
  return Array.from({ length: Math.floor(a / pas + 1e-9) - premiere + 1 }, (_, i) => (premiere + i) * pas);
}

export function Scene({ cadre, formes, resume }: { cadre: Cadre; formes: Forme[]; resume: string }) {
  const decoupe = useId();
  const { x: X, y: Y, noms: [nomX, nomY] = ['', ''], carre = false, gradues = 'xy' } = cadre;
  const marge = { gauche: gradues === 'xy' ? 34 : 14, droite: 14, haut: nomY ? 26 : 12, bas: gradues === 'aucun' ? 12 : nomX ? 42 : 26 };
  const l = LARGEUR - marge.gauche - marge.droite;
  const h = carre ? (l * (Y[1] - Y[0])) / (X[1] - X[0]) : 230;
  const px = (v: number) => marge.gauche + ((v - X[0]) / (X[1] - X[0])) * l;
  const py = (v: number) => marge.haut + h - ((v - Y[0]) / (Y[1] - Y[0])) * h;
  const chemin = (points: Point[]) => points.map(([a, b], i) => `${i ? 'L' : 'M'}${px(a).toFixed(1)} ${py(b).toFixed(1)}`).join('');
  const etiquettes: ReactNode[] = [];

  /** Un nom écrit près d'une forme, sans sortir du cadre. */
  const nommer = (nom: string, x: number, y: number, vers: Point) => {
    const longueur = nom.length * 7.5;
    const ancre = vers[0] > 0.35 ? 'start' : vers[0] < -0.35 ? 'end' : 'middle';
    const gauche = ancre === 'start' ? x : ancre === 'end' ? x - longueur : x - longueur / 2;
    const decale = Math.max(4 - gauche, Math.min(0, LARGEUR - 4 - gauche - longueur));
    etiquettes.push(
      <text key={etiquettes.length} className="nom-forme" x={x + decale} y={Math.min(marge.haut + h - 4, Math.max(12, y + 4.5))} textAnchor={ancre}>
        {nom}
      </text>,
    );
  };

  const dessins = formes.map((f, i) => {
    if (f.forme === 'courbe') return <path key={i} className={`trace ${f.trait}`} strokeDasharray={f.tirets ? '6 5' : undefined} d={chemin(f.points)} />;
    if (f.forme === 'aire') return <path key={i} className={`aire ${f.trait}`} d={`${chemin(f.points)}Z`} />;
    if (f.forme === 'rectangle') {
      const [x1, x2] = [px(f.de[0]), px(f.a[0])];
      const [y1, y2] = [py(f.a[1]), py(f.de[1])];
      if (f.nom) nommer(f.nom, (x1 + x2) / 2, (y1 + y2) / 2, [0, 0]);
      // Deux pixels vides séparent deux rectangles voisins.
      return <rect key={i} className={`plein ${f.trait}`} x={x1} y={y1} width={Math.max(1, x2 - x1 - 2)} height={y2 - y1} />;
    }
    if (f.forme === 'point') {
      const [x, y] = [px(f.en[0]), py(f.en[1])];
      if (f.nom) nommer(f.nom, x + 10, y - 9, [1, 0]);
      return <circle key={i} className={`rond ${f.trait}`} cx={x} cy={y} r={5} />;
    }
    const [x1, y1, x2, y2] = [px(f.de[0]), py(f.de[1]), px(f.a[0]), py(f.a[1])];
    const longueur = Math.hypot(x2 - x1, y2 - y1);
    const [dx, dy] = longueur ? [(x2 - x1) / longueur, (y2 - y1) / longueur] : [0, 0];
    if (f.nom && f.nomAuMilieu) longueur > 24 && nommer(f.nom, (x1 + x2) / 2 - 9 * dy, (y1 + y2) / 2 + 9 * dx, [-dy, dx]);
    else if (f.nom) nommer(f.nom, x2 + 11 * dx, y2 + 11 * dy, [dx, dy]);
    const pointe = f.fleche && longueur > 1;
    const recul = pointe ? Math.min(9, longueur) : 0;
    const [bx, by] = [x2 - recul * dx, y2 - recul * dy];
    return (
      <g key={i}>
        <line className={`trace ${f.trait}`} strokeDasharray={f.tirets ? '6 5' : undefined} x1={x1} y1={y1} x2={bx} y2={by} />
        {pointe && <path className={`pointe ${f.trait}`} d={`M${x2} ${y2}L${bx - 5 * dy} ${by + 5 * dx}L${bx + 5 * dy} ${by - 5 * dx}Z`} />}
      </g>
    );
  });

  return (
    <svg className="scene" viewBox={`0 0 ${LARGEUR} ${(marge.haut + h + marge.bas).toFixed(0)}`} role="img" aria-label={resume}>
      <clipPath id={decoupe}>
        <rect x={marge.gauche - 6} y={marge.haut - 6} width={l + 12} height={h + 12} />
      </clipPath>
      {gradues !== 'aucun' &&
        graduations(X).map((v) => (
          <g key={`x${v}`}>
            {gradues === 'xy' && <line className="grille" x1={px(v)} x2={px(v)} y1={marge.haut} y2={marge.haut + h} />}
            <text className="graduation" x={px(v)} y={marge.haut + h + 16} textAnchor="middle">
              {ecrire(v)}
            </text>
          </g>
        ))}
      {gradues === 'xy' &&
        graduations(Y).map((v) => (
          <g key={`y${v}`}>
            <line className="grille" x1={marge.gauche} x2={marge.gauche + l} y1={py(v)} y2={py(v)} />
            <text className="graduation" x={marge.gauche - 7} y={py(v) + 4} textAnchor="end">
              {ecrire(v)}
            </text>
          </g>
        ))}
      {Y[0] <= 0 && gradues !== 'aucun' && <line className="axe" x1={marge.gauche} x2={marge.gauche + l} y1={py(0)} y2={py(0)} />}
      {X[0] <= 0 && gradues === 'xy' && <line className="axe" x1={px(0)} x2={px(0)} y1={marge.haut} y2={marge.haut + h} />}
      {nomX && (
        <text className="graduation" x={marge.gauche + l / 2} y={marge.haut + h + 34} textAnchor="middle">
          {nomX}
        </text>
      )}
      {nomY && (
        <text className="graduation" x={gradues === 'xy' ? 4 : marge.gauche} y={14}>
          {nomY}
        </text>
      )}
      <g clipPath={`url(#${decoupe})`}>{dessins}</g>
      {etiquettes}
    </svg>
  );
}
