'use client';

import 'leaflet/dist/leaflet.css';
import type { LatLngTuple, LayerGroup, Map as CarteLeaflet } from 'leaflet';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

export type Repere = { id: string; nom: string; lat: number; lng: number; href?: string };

type Leaflet = typeof import('leaflet');

const FRANCE: LatLngTuple = [46.6, 2.4];
const ZOOM_SITE = 15;

// La marque dans une épingle, aux couleurs de l'app
const epingle = `<svg viewBox="0 0 32 40" width="32" height="40" aria-hidden="true">
  <path d="M16 38.5S29 26.6 29 16A13 13 0 0 0 3 16c0 10.6 13 22.5 13 22.5Z" style="fill: var(--color-accent)" stroke="#fff" stroke-width="2"/>
  <path d="m11.5 11.5 9 9m0-9-9 9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
</svg>`;

type Proprietes = {
  reperes: Repere[];
  libelle: string;
  // sans placer, la carte se regarde ; avec, un toucher ou un glisser déplace le repère
  placer?: (lat: number, lng: number) => void;
  className?: string;
};

// Leaflet touche à window dès son import : il ne se charge qu'une fois la page affichée
export function Carte({ reperes, libelle, placer, className = '' }: Proprietes) {
  const conteneur = useRef<HTMLDivElement>(null);
  const leaflet = useRef<{ L: Leaflet; carte: CarteLeaflet; calque: LayerGroup } | null>(null);
  const cadree = useRef(false);
  const placerActuel = useRef(placer);
  const [prete, setPrete] = useState(false);
  const router = useRouter();

  useEffect(() => {
    placerActuel.current = placer;
  });

  useEffect(() => {
    let annulee = false;
    let carte: CarteLeaflet | undefined;
    import('leaflet').then((L) => {
      if (annulee || !conteneur.current) return;
      carte = L.map(conteneur.current, { zoomControl: false, scrollWheelZoom: false });
      carte.attributionControl.setPrefix(false);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(carte);
      carte.on('click', ({ latlng }) => placerActuel.current?.(latlng.lat, latlng.lng));
      leaflet.current = { L, carte, calque: L.layerGroup().addTo(carte) };
      setPrete(true);
    });
    return () => {
      annulee = true;
      carte?.remove();
      leaflet.current = null;
      cadree.current = false;
    };
  }, []);

  // La carte ne se recadre que si les repères changent vraiment, pas à chaque rendu du parent
  const cle = JSON.stringify(reperes);
  const deplacable = Boolean(placer);

  useEffect(() => {
    if (!prete || !leaflet.current) return;
    const { L, carte, calque } = leaflet.current;
    const liste: Repere[] = JSON.parse(cle);
    const icon = L.divIcon({
      className: '',
      html: epingle,
      iconSize: [32, 40],
      iconAnchor: [16, 39],
    });

    calque.clearLayers();
    for (const repere of liste) {
      const marqueur = L.marker([repere.lat, repere.lng], {
        icon,
        title: repere.nom,
        alt: repere.nom,
        draggable: deplacable,
      }).addTo(calque);
      const { href } = repere;
      if (href) marqueur.on('click', () => router.push(href));
      marqueur.on('dragend', () => {
        const { lat, lng } = marqueur.getLatLng();
        placerActuel.current?.(lat, lng);
      });
    }

    if (liste.length === 0) {
      carte.setView(FRANCE, 5);
    } else if (liste.length === 1) {
      // un repère qu'on vient d'ajuster ne doit pas faire perdre le zoom choisi pour le placer
      const zoom = cadree.current ? Math.max(carte.getZoom(), ZOOM_SITE) : ZOOM_SITE;
      carte.setView([liste[0].lat, liste[0].lng], zoom);
    } else {
      carte.fitBounds(
        liste.map((repere): LatLngTuple => [repere.lat, repere.lng]),
        { padding: [40, 40], maxZoom: ZOOM_SITE },
      );
    }
    cadree.current = true;
  }, [prete, cle, deplacable, router]);

  // isolate : sans lui, les calques de Leaflet passeraient devant la barre de navigation
  return (
    <div
      ref={conteneur}
      role="region"
      aria-label={libelle}
      className={`isolate overflow-hidden bg-trait ${className}`}
    />
  );
}
