'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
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
    const { error } = await authClient.signIn.emailOtp({ email, otp: code });
    setEnCours(false);
    if (error) {
      setErreur('Code incorrect ou expiré.');
      return;
    }
    router.replace('/');
    router.refresh();
  }

  return codeEnvoye ? (
    <form onSubmit={seConnecter} className="flex flex-col gap-4">
      <p>
        Code envoyé à <strong>{email}</strong>.
      </p>
      <label className="flex flex-col gap-2 font-semibold">
        Code reçu
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          autoFocus
          className="h-14 rounded-xl border-2 border-stone-800 px-4 text-center text-2xl tracking-[0.5em]"
        />
      </label>
      {erreur && <p className="font-semibold text-red-700">{erreur}</p>}
      <button
        disabled={enCours}
        className="h-14 rounded-xl bg-stone-900 text-lg font-bold text-white disabled:opacity-50"
      >
        Se connecter
      </button>
      <button type="button" onClick={() => setCodeEnvoye(false)} className="h-12 underline">
        Changer d’adresse
      </button>
    </form>
  ) : (
    <form onSubmit={demanderCode} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 font-semibold">
        Adresse e-mail
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
          className="h-14 rounded-xl border-2 border-stone-800 px-4 text-lg"
        />
      </label>
      {erreur && <p className="font-semibold text-red-700">{erreur}</p>}
      <button
        disabled={enCours}
        className="h-14 rounded-xl bg-stone-900 text-lg font-bold text-white disabled:opacity-50"
      >
        Recevoir un code
      </button>
    </form>
  );
}
