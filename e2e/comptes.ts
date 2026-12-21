// Des comptes réservés aux tests de bout en bout, recréés à chaque lancement : un par worker, pour
// que plusieurs fichiers de tests tournent en même temps sans toucher aux mêmes données
export const nombreDeComptes = 3;

export const emailDuCompte = (compte: number) => `e2e-${compte + 1}@croix.test`;
export const sessionDuCompte = (compte: number) => `playwright/.auth/session-${compte + 1}.json`;

const compteDuWorker = Number(process.env.TEST_PARALLEL_INDEX ?? 0);
export const emailE2e = emailDuCompte(compteDuWorker);
export const sessionE2e = sessionDuCompte(compteDuWorker);
