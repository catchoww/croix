'use client';

import 'leaflet/dist/leaflet.css';
import type { LatLngTuple, LayerGroup, Map as CarteLeaflet } from 'leaflet';
import { useRouter } from 'next/navigation';
import { bandeDe } from '@/domaine/cotations';
import { useEffect, useRef, useState } from 'react';

// Un site est une épingle ; une ligne, une pastille à sa cotation. Les voisines se montrent
// en retrait, pour se repérer, et ne se déplacent pas.
export type Repere = {
  id: string;
  nom: string;
  lat: number;
  lng: number;
  href?: string;
  cotation?: string | null;
  voisine?: boolean;
};

type Leaflet = typeof import('leaflet');

const FRANCE: LatLngTuple = [46.6, 2.4];
const ZOOM_SITE = 15;
// en deçà, les pastilles des lignes se chevauchent : elles deviennent des points
const ZOOM_COTATIONS = 18;

// La marque dans une épingle, aux couleurs de l'app
const epingle = `<svg viewBox="0 0 32 40" width="32" height="40" aria-hidden="true">
  <path d="M16 38.5S29 26.6 29 16A13 13 0 0 0 3 16c0 10.6 13 22.5 13 22.5Z" style="fill: var(--color-accent)" stroke="#fff" stroke-width="2"/>
  <path style="fill: var(--color-sur-accent)" d="M10.7 10.7c3.1 1.5 5.9 3.9 8.3 7.3-3.5-2.1-6.3-4.5-8.3-7.3ZM21.3 10.1c-2 3.1-4.6 6.1-7.4 8.4 1.6-3.3 4.2-6.2 7.4-8.4Z"/>
</svg>`;

type Proprietes = {
  reperes: Repere[];
  libelle: string;
  // sans placer, la carte se regarde ; avec, un toucher ou un glisser déplace le repère
  placer?: (lat: number, lng: number) => void;
  // là où regarder tant qu'il n'y a aucun repère, le site pour placer sa première ligne
  centre?: { lat: number; lng: number } | null;
  // 15 pour voir un site dans son coin, 18 pour distinguer deux blocs
  zoom?: number;
  className?: string;
};

const echapper = (texte: string) => texte.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// Leaflet touche à window dès son import : il ne se charge qu'une fois la page affichée
export function Carte({
  reperes,
  libelle,
  placer,
  centre = null,
  zoom = ZOOM_SITE,
  className = '',
}: Proprietes) {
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
      const nouvelle = L.map(conteneur.current, { zoomControl: false, scrollWheelZoom: false });
      nouvelle.attributionControl.setPrefix(false);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(nouvelle);
      nouvelle.on('click', ({ latlng }) => placerActuel.current?.(latlng.lat, latlng.lng));
      const element = conteneur.current;
      nouvelle.on('zoomend', () =>
        element.toggleAttribute('data-loin', nouvelle.getZoom() < ZOOM_COTATIONS),
      );
      carte = nouvelle;
      leaflet.current = { L, carte: nouvelle, calque: L.layerGroup().addTo(nouvelle) };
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
  const cle = JSON.stringify({ reperes, centre });
  const deplacable = Boolean(placer);

  useEffect(() => {
    if (!prete || !leaflet.current) return;
    const { L, carte, calque } = leaflet.current;
    const { reperes: liste, centre: vers } = JSON.parse(cle) as {
      reperes: Repere[];
      centre: Proprietes['centre'];
    };
    const iconeSite = L.divIcon({
      className: '',
      html: epingle,
      iconSize: [32, 40],
      iconAnchor: [16, 39],
    });
    const iconeLigne = (
      repere: Repere,
      bande = repere.cotation ? bandeDe(repere.cotation) : undefined,
    ) =>
      L.divIcon({
        className: '',
        html: `<span class="repere-ligne"${repere.voisine ? ' data-voisine' : ''}${bande ? ` data-bande="${bande}"` : ''}>${echapper(repere.cotation ?? '?')}</span>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

    calque.clearLayers();
    for (const repere of liste) {
      const marqueur = L.marker([repere.lat, repere.lng], {
        icon: repere.cotation === undefined ? iconeSite : iconeLigne(repere),
        title: repere.nom,
        alt: repere.nom,
        draggable: deplacable && !repere.voisine,
        zIndexOffset: repere.voisine ? 0 : 1000,
      }).addTo(calque);
      const { href } = repere;
      if (href) marqueur.on('click', () => router.push(href));
      marqueur.on('dragend', () => {
        const { lat, lng } = marqueur.getLatLng();
        placerActuel.current?.(lat, lng);
      });
    }

    const place = liste.find((repere) => !repere.voisine);
    if (deplacable && cadree.current) {
      // en plaçant, la vue reste où le doigt l'a mise : elle ne suit le repère que s'il en sort,
      // quand la position du téléphone l'envoie plus loin par exemple
      if (place && !carte.getBounds().contains([place.lat, place.lng])) {
        carte.panTo([place.lat, place.lng]);
      }
    } else if (liste.length === 0) {
      if (vers) carte.setView([vers.lat, vers.lng], zoom);
      else carte.setView(FRANCE, 5);
    } else if (place && liste.filter((repere) => !repere.voisine).length === 1) {
      // une ligne parmi ses voisines : la vue se centre sur elle, les autres l'entourent
      carte.setView([place.lat, place.lng], zoom);
    } else if (liste.length === 1) {
      carte.setView([liste[0].lat, liste[0].lng], zoom);
    } else {
      carte.fitBounds(
        liste.map((repere): LatLngTuple => [repere.lat, repere.lng]),
        { padding: [40, 40], maxZoom: zoom },
      );
    }
    cadree.current = true;
  }, [prete, cle, deplacable, zoom, router]);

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
