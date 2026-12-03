package tg.zener.famili.payments;

/**
 * Fournisseur de paiement mobile money (Moov Money, Mixx by Yas). Le client confirme sur son téléphone ; le fournisseur
 * prévient ensuite du résultat (rappel ou interrogation). Le fournisseur réel (agrégateur) se branchera ici.
 */
public interface MobileMoneyProvider {

    /** Demande de paiement envoyée au téléphone du client ; renvoie la référence du fournisseur. */
    String request(long paymentId, String provider, String phone, long amount, String label);

    /** Remboursement d'un paiement réussi (commande annulée). */
    void refund(long paymentId, String providerRef, long amount);
}
