'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { arriverSurLeCompte } from '@/hors-ligne/compte';
import { authClient } from '@/lib/auth-client';

export function FormulaireConnexion() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeEnvoye, setCodeEnvoye] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function demanderCode(event: FormEvent) {
    event.preventDefault();
    setEnCours(true);
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
    setEnCours(false);
    if (error) {
      setErreur('Impossible d’envoyer le code, vérifie l’adresse.');
      return;
    }
    setErreur(null);
    setCodeEnvoye(true);
  }

  async function seConnecter(event: FormEvent) {
    event.preventDefault();
    setEnCours(true);
    const { data, error } = await authClient.signIn.emailOtp({ email, otp: code });
    if (error) {
      setEnCours(false);
      setErreur('Code incorrect ou expiré.');
      return;
    }
    await entrer(data.user.id);
  }

  async function entrerEnDemo() {
    setEnCours(true);
    const { data, error } = await authClient.$fetch<{ utilisateurId: string }>('/demo', {
      method: 'POST',
    });
    if (error) {
      setEnCours(false);
      setErreur('Le compte démo n’est pas disponible pour le moment.');
      return;
    }
    await entrer(data.utilisateurId);
  }

  async function entrer(utilisateurId: string) {
    await arriverSurLeCompte(utilisateurId);
    router.replace('/');
    router.refresh();
  }

  return codeEnvoye ? (
    <form onSubmit={seConnecter} className="flex flex-col gap-4">
      <p className="text-gris">
        Code envoyé à <span className="text-encre">{email}</span>
      </p>
      <label className="flex flex-col gap-2 text-sm text-gris">
        Code à 6 chiffres
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          className="h-16 champ text-center font-chiffres text-4xl font-medium tracking-[0.4em]"
        />
      </label>
      {erreur && (
        <p role="alert" className="text-sm text-erreur">
          {erreur}
        </p>
      )}
      <button
        disabled={enCours}
        className="bouton h-14 rounded-2xl bg-accent text-lg text-white active:bg-accent-presse"
      >
        Se connecter
      </button>
      <button
        type="button"
        onClick={() => setCodeEnvoye(false)}
        className="bouton h-12 rounded-2xl font-normal text-gris active:bg-trait"
      >
        Changer d’adresse
      </button>
    </form>
  ) : (
    <>
      <form onSubmit={demanderCode} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-sm text-gris">
          Adresse e-mail
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="toi@exemple.fr"
            required
            className="h-14 champ text-lg"
          />
        </label>
        {erreur && (
          <p role="alert" className="text-sm text-erreur">
            {erreur}
          </p>
        )}
        <button
          disabled={enCours}
          className="bouton h-14 rounded-2xl bg-accent text-lg text-white active:bg-accent-presse"
        >
          {enCours ? 'Envoi du code…' : 'Recevoir un code'}
        </button>
      </form>
      <div className="flex flex-col gap-2 border-t border-trait pt-8">
        <button
          type="button"
          onClick={entrerEnDemo}
          disabled={enCours}
          className="bouton h-12 rounded-2xl border border-trait bg-surface active:bg-releve"
        >
          Voir le compte démo
        </button>
        <p className="text-center text-sm text-gris">Huit mois de séances, en lecture seule.</p>
      </div>
    </>
  );
}
