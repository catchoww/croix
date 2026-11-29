'use client';

import type { SeanceLocale } from '@/hors-ligne/base';
import { Confirmation } from '../confirmation';
import { aujourdhui } from '../dates';
import { PartageSeance } from './partage-seance';

export function DetailsSeance({
  seance,
  onModifier,
  onSupprimer,
}: {
  seance: SeanceLocale;
  onModifier: (seance: SeanceLocale) => void;
  onSupprimer: () => void;
}) {
  return (
    <section className="flex flex-col gap-3 border-t border-trait pt-6">
      <h2 className="text-lg font-medium">La séance</h2>
      <label className="flex flex-col gap-1 text-sm text-gris">
        Date
        <input
          type="date"
          defaultValue={seance.date}
          max={aujourdhui()}
          required
          onChange={(event) => {
            const date = event.target.value;
            if (date && date !== seance.date) onModifier({ ...seance, date });
          }}
          className="h-12 champ text-base"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm text-gris">
        Notes
        <textarea
          defaultValue={seance.notes ?? ''}
          maxLength={2000}
          rows={3}
          placeholder="Conditions, partenaires, sensations…"
          // enregistrée en quittant le champ, pas à chaque lettre
          onBlur={(event) => {
            const notes = event.target.value.trim() || null;
            if (notes !== (seance.notes ?? null)) onModifier({ ...seance, notes });
          }}
          className="champ py-3 text-base"
        />
      </label>
      <PartageSeance seanceId={seance.id} />
      <Confirmation
        libelle="Supprimer la séance"
        question="La séance et tout ce qui y est noté seront supprimés, sur ce téléphone comme sur le serveur."
        confirmer="Supprimer"
        onConfirmer={onSupprimer}
      />
    </section>
  );
}
