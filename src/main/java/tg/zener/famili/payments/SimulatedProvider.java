package tg.zener.famili.payments;

import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Fournisseur simulé : le paiement est confirmé automatiquement après app.payments.simulated-confirm-seconds (job de
 * PaymentService), ou à la main par /api/dev/payments/{id}/confirm (DEV_ENDPOINTS=true). Un numéro qui finit par 99
 * échoue (pour tester le refus).
 */
@Component
public class SimulatedProvider implements MobileMoneyProvider {

    private static final Logger log = LoggerFactory.getLogger(SimulatedProvider.class);

    @Override
    public String request(long paymentId, String provider, String phone, long amount, String label) {
        String ref = (provider.equals("MOOV") ? "MOOV-" : "MIXX-") + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        log.info("Paiement simulé {} : {} F demandés au {} ({}) · {}", ref, amount, phone, provider, label);
        return ref;
    }

    @Override
    public void refund(long paymentId, String providerRef, long amount) {
        log.info("Remboursement simulé de {} F ({})", amount, providerRef);
    }
}
