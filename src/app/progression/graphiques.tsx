'use client';

import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Rectangle,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type TooltipContentProps,
} from 'recharts';

export type PointMax = {
  mois: string;
  libelle: string;
  titre: string;
  cotation: string | null;
  rang: number | null;
};

export type PointVolume = {
  seanceId: string;
  libelle: string;
  titre: string;
  enchainees: number;
  nonEnchainees: number;
};

const couleurs = {
  accent: 'var(--color-accent)',
  grisClair: 'var(--color-gris-clair)',
  trait: 'var(--color-trait)',
  texte: 'var(--color-gris)',
  fond: 'var(--color-surface)',
};

const graduation = { fontSize: 12, fill: couleurs.texte };
const marges = { top: 8, right: 8, bottom: 0, left: 0 };
const taille = { width: '100%', height: 200 };

export function GraphiqueMax({ points }: { points: PointMax[] }) {
  const cotations = new Map<number, string>();
  for (const point of points) {
    if (point.rang !== null && point.cotation !== null) cotations.set(point.rang, point.cotation);
  }
  const rangs = [...cotations.keys()].sort((a, b) => a - b);

  return (
    <LineChart responsive data={points} style={taille} margin={marges}>
      <CartesianGrid vertical={false} stroke={couleurs.trait} />
      <XAxis
        dataKey="libelle"
        tick={graduation}
        tickLine={false}
        axisLine={{ stroke: couleurs.trait }}
        interval="preserveStartEnd"
        minTickGap={8}
      />
      <YAxis
        ticks={rangs}
        domain={[rangs[0] - 10, rangs[rangs.length - 1] + 10]}
        tickFormatter={(rang: number) => cotations.get(rang) ?? ''}
        tick={graduation}
        tickLine={false}
        axisLine={false}
        width={36}
      />
      <Tooltip
        content={InfoMax}
        filterNull={false}
        cursor={{ stroke: couleurs.texte, strokeWidth: 1 }}
      />
      <Line
        dataKey="rang"
        stroke={couleurs.accent}
        strokeWidth={2}
        connectNulls
        dot={{ r: 4, fill: couleurs.accent, stroke: couleurs.fond, strokeWidth: 2 }}
        activeDot={{ r: 6, fill: couleurs.accent, stroke: couleurs.fond, strokeWidth: 2 }}
        isAnimationActive={false}
      />
    </LineChart>
  );
}

function InfoMax({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as PointMax | undefined;
  if (!active || !point) return null;

  return (
    <Bulle titre={point.titre}>
      {point.cotation ? (
        <Valeur couleur={couleurs.accent} valeur={point.cotation} libelle="cotation max" />
      ) : (
        <p className="text-sm text-gris">pas de nouvelle croix</p>
      )}
    </Bulle>
  );
}

// La barre du haut garde les coins arrondis ; 2 px de fond séparent les deux parties
function partie(dessus: boolean) {
  return function Partie({ x, y, width, height, payload }: BarShapeProps) {
    const point = payload as PointVolume;
    const enHaut = dessus || point.nonEnchainees === 0;
    const espace = dessus && point.enchainees > 0 ? 2 : 0;
    return (
      <Rectangle
        x={x}
        y={y}
        width={width}
        height={Math.max(height - espace, 0)}
        radius={enHaut ? [4, 4, 0, 0] : 0}
        fill={dessus ? couleurs.grisClair : couleurs.accent}
      />
    );
  };
}

export function GraphiqueVolume({ points }: { points: PointVolume[] }) {
  return (
    <BarChart responsive data={points} style={taille} margin={marges}>
      <CartesianGrid vertical={false} stroke={couleurs.trait} />
      <XAxis
        dataKey="libelle"
        tick={graduation}
        tickLine={false}
        axisLine={{ stroke: couleurs.trait }}
        interval="preserveStartEnd"
        minTickGap={8}
      />
      <YAxis
        domain={[0, 'dataMax']}
        allowDecimals={false}
        tick={graduation}
        tickLine={false}
        axisLine={false}
        width={28}
      />
      <Tooltip content={InfoVolume} cursor={{ fill: couleurs.trait, opacity: 0.6 }} />
      <Bar
        dataKey="enchainees"
        stackId="volume"
        maxBarSize={24}
        shape={partie(false)}
        isAnimationActive={false}
      />
      <Bar
        dataKey="nonEnchainees"
        stackId="volume"
        maxBarSize={24}
        shape={partie(true)}
        isAnimationActive={false}
      />
    </BarChart>
  );
}

function InfoVolume({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as PointVolume | undefined;
  if (!active || !point) return null;

  return (
    <Bulle titre={point.titre}>
      <Valeur
        couleur={couleurs.accent}
        valeur={point.enchainees}
        libelle={point.enchainees > 1 ? 'enchaînées' : 'enchaînée'}
      />
      <Valeur
        couleur={couleurs.grisClair}
        valeur={point.nonEnchainees}
        libelle={point.nonEnchainees > 1 ? 'pas enchaînées' : 'pas enchaînée'}
      />
    </Bulle>
  );
}

function Bulle({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-trait bg-surface px-3 py-2 shadow-sm">
      <p className="text-xs text-gris first-letter:uppercase">{titre}</p>
      {children}
    </div>
  );
}

function Valeur({
  couleur,
  valeur,
  libelle,
}: {
  couleur: string;
  valeur: string | number;
  libelle: string;
}) {
  return (
    <p className="flex items-center gap-2">
      <span className="h-0.5 w-3 rounded-full" style={{ background: couleur }} />
      <span className="font-chiffres text-lg font-semibold text-encre">{valeur}</span>
      <span className="text-sm text-gris">{libelle}</span>
    </p>
  );
}
