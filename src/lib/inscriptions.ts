// Sur un serveur personnel ouvert à tous, les visiteurs passent par le compte démo : les comptes
// déjà créés se connectent, les autres adresses ne reçoivent rien
export const inscriptionsFermees = () => process.env.INSCRIPTIONS_FERMEES === '1';
