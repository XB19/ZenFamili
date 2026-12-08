package tg.zener.famili.payments;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.common.Notifications;
import tg.zener.famili.common.Settings;
import tg.zener.famili.security.Auth;

/**
 * Paiements mobile money : demande envoyée au téléphone du client, en attente jusqu'à confirmation (délai
 * payment.timeout_minutes), puis réussi, échoué ou expiré. Un paiement réussi publie l'événement Paid, que la commande
 * de carte et la recharge écoutent. Le client interroge GET /api/payments/{id} pendant l'écran « Paiement en attente ».
 */
@Service
@RestController
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    /** Paiement réussi : la suite (commande de carte payée, carte rechargée) est donnée par l'écouteur de son objet. */
    public record Paid(long paymentId, String purpose, Long purposeId) {}

    private final Db db;
    private final Settings settings;
    private final MobileMoneyProvider provider;
    private final ApplicationEventPublisher events;
    private final Notifications notifications;
    private final long simulatedSeconds;
    private final boolean devEndpoints;

    public PaymentService(Db db, Settings settings, MobileMoneyProvider provider, ApplicationEventPublisher events, Notifications notifications,
                          @Value("${app.payments.simulated-confirm-seconds}") long simulatedSeconds,
                          @Value("${app.dev-endpoints}") boolean devEndpoints) {
        this.db = db;
        this.settings = settings;
        this.provider = provider;
        this.events = events;
        this.notifications = notifications;
        this.simulatedSeconds = simulatedSeconds;
        this.devEndpoints = devEndpoints;
    }

    static String providerCode(String p) {
        String v = p == null ? "" : p.trim().toUpperCase();
        return switch (v) {
            case "MOOV", "MOOV_MONEY", "FLOOZ" -> "MOOV";
            case "MIXX", "MIXX_BY_YAS", "YAS", "TMONEY" -> "MIXX";
            case "CORIS", "CORIS_MONEY" -> "CORIS";
            case "VISA", "MASTERCARD", "CARTE", "CARTE_BANCAIRE" -> "VISA";
            case "ECOBANK", "ECOBANK_MOBILE" -> "ECOBANK";
            default -> throw new ApiException("Moyen de paiement : MIXX (Mixx by Yas), MOOV (Moov Money), CORIS (Coris Money), VISA (carte bancaire) ou ECOBANK");
        };
    }

    /** Crée la demande de paiement et l'envoie au téléphone du client. */
    @Transactional
    public Map<String, Object> create(long accountId, String providerName, String phone, long amount, String purpose, Long purposeId,
                                      String cardNumber, String label) {
        String p = providerCode(providerName);
        String ph = tg.zener.famili.accounts.OtpService.phone(phone);
        long id = db.insert("""
                \sINSERT INTO payment (uuid, account_id, provider, phone, amount, purpose, purpose_id, card_number, expires_at)
                VALUES (:u, :a, :p, :ph, :am, :pu, :pi, :c, now() + make_interval(mins => CAST(:m AS int)))""",
                Db.p("u", UUID.randomUUID(), "a", accountId, "p", p, "ph", ph, "am", amount, "pu", purpose, "pi", purposeId,
                        "c", cardNumber, "m", settings.getLong("payment.timeout_minutes", 3)));
        String ref = provider.request(id, p, ph, amount, label);
        db.update("UPDATE payment SET provider_ref = :r WHERE id = :id", Db.p("id", id, "r", ref));
        return get(id);
    }

    public Map<String, Object> get(long id) {
        return db.require("""
                \sSELECT id, provider, CASE provider WHEN 'MOOV' THEN 'Moov Money' WHEN 'CORIS' THEN 'Coris Money'
                                     WHEN 'VISA' THEN 'Carte Visa / Mastercard' WHEN 'ECOBANK' THEN 'Ecobank' ELSE 'Mixx by Yas' END AS provider_label, phone,
                       amount, purpose, purpose_id, card_number, status,
                       CASE status WHEN 'EN_ATTENTE' THEN 'Confirmez le paiement sur votre téléphone' WHEN 'REUSSI' THEN 'Paiement réussi'
                                   WHEN 'ECHOUE' THEN 'Paiement refusé' WHEN 'EXPIRE' THEN 'Paiement expiré' ELSE 'Remboursé' END AS status_label,
                       provider_ref, failure_reason, result, expires_at, confirmed_at, created_at, account_id
                FROM payment WHERE id = :id""", Db.p("id", id), "Paiement introuvable");
    }

    /** État d'un paiement (écran « Paiement en attente »). */
    @GetMapping("/api/payments/{id}")
    public Map<String, Object> status(@PathVariable long id) {
        Map<String, Object> p = get(id);
        if (((Number) p.get("accountId")).longValue() != Auth.accountId()) {
            throw ApiException.notFound("Paiement introuvable");
        }
        p.remove("accountId");
        return p;
    }

    /** Résultat du fournisseur (rappel ou simulation). */
    @Transactional
    public void settle(long id, boolean ok, String reason) {
        Map<String, Object> p = db.one("SELECT id, status, purpose, purpose_id, account_id, amount FROM payment WHERE id = :id FOR UPDATE",
                Db.p("id", id));
        if (p == null || !"EN_ATTENTE".equals(p.get("status"))) {
            return;
        }
        db.update("UPDATE payment SET status = :s, confirmed_at = now(), failure_reason = :r WHERE id = :id",
                Db.p("id", id, "s", ok ? "REUSSI" : "ECHOUE", "r", ok ? null : reason));
        long account = ((Number) p.get("accountId")).longValue();
        if (ok) {
            events.publishEvent(new Paid(id, (String) p.get("purpose"), p.get("purposeId") == null ? null : ((Number) p.get("purposeId")).longValue()));
        } else {
            notifications.send(account, "PAIEMENT", "Paiement mobile money refusé", reason == null ? "Le paiement n'a pas abouti" : reason,
                    "payments/" + id);
        }
    }

    public void refund(long id) {
        Map<String, Object> p = db.one("SELECT provider_ref, amount, status FROM payment WHERE id = :id", Db.p("id", id));
        if (p != null && "REUSSI".equals(p.get("status"))) {
            provider.refund(id, (String) p.get("providerRef"), ((Number) p.get("amount")).longValue());
            db.update("UPDATE payment SET status = 'REMBOURSE' WHERE id = :id", Db.p("id", id));
        }
    }

    /** Chaque seconde : paiements expirés ; fournisseur simulé : confirmation automatique (numéro finissant par 99 : refus). */
    @Scheduled(fixedDelay = 1_000, initialDelay = 5_000)
    public void tick() {
        try {
            for (Map<String, Object> p : db.list("""
                    \sSELECT id FROM payment WHERE status = 'EN_ATTENTE' AND expires_at < now()""")) {
                db.update("UPDATE payment SET status = 'EXPIRE' WHERE id = :id AND status = 'EN_ATTENTE'", Db.p("id", p.get("id")));
            }
            if (provider instanceof SimulatedProvider && simulatedSeconds > 0) {
                List<Map<String, Object>> due = db.list("""
                        \sSELECT id, phone FROM payment WHERE status = 'EN_ATTENTE'
                          AND created_at < now() - make_interval(secs => CAST(:s AS int))""", Db.p("s", simulatedSeconds));
                for (Map<String, Object> p : due) {
                    boolean fail = ((String) p.get("phone")).endsWith("99");
                    settle(((Number) p.get("id")).longValue(), !fail, fail ? "Solde mobile money insuffisant (simulation)" : null);
                }
            }
        } catch (RuntimeException e) {
            log.warn("Paiements : {}", e.getMessage());
        }
    }

    // ------------------------------------------------------------------ développement

    @PostMapping("/api/dev/payments/{id}/confirm")
    public Map<String, Object> devConfirm(@PathVariable long id) {
        requireDev();
        settle(id, true, null);
        return get(id);
    }

    @PostMapping("/api/dev/payments/{id}/fail")
    public Map<String, Object> devFail(@PathVariable long id) {
        requireDev();
        settle(id, false, "Refusé (simulation)");
        return get(id);
    }

    private void requireDev() {
        if (!devEndpoints || !(provider instanceof SimulatedProvider)) {
            throw ApiException.notFound("Introuvable");
        }
    }
}
