package tg.zener.famili.cards;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.common.Notifications;
import tg.zener.famili.payments.PaymentService;
import tg.zener.famili.security.Auth;
import tg.zener.famili.zener.ZenerClient;

/**
 * ZenCards du client : liées au compte par numéro + PIN (vérifiés au Station Manager), soldes et historique lus en
 * direct, choix du PIN d'une carte remise, recharge par mobile money. Les cartes elles-mêmes restent au Station Manager.
 */
@RestController
public class CardController {

    private static final Logger log = LoggerFactory.getLogger(CardController.class);

    private final Db db;
    private final ZenerClient zener;
    private final PaymentService payments;
    private final Notifications notifications;

    public CardController(Db db, ZenerClient zener, PaymentService payments, Notifications notifications) {
        this.db = db;
        this.zener = zener;
        this.payments = payments;
        this.notifications = notifications;
    }

    /** Carte liée au compte connecté, sinon 404. */
    public Map<String, Object> linked(long id, long accountId) {
        return db.require("SELECT id, card_number, label, linked_at FROM linked_card WHERE id = :id AND account_id = :a",
                Db.p("id", id, "a", accountId), "Carte introuvable");
    }

    /** Cartes du compte avec leur état au Station Manager (une carte injoignable n'empêche pas les autres). */
    @GetMapping("/api/cards")
    public List<Map<String, Object>> list() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> c : db.list("SELECT id, card_number, label, linked_at FROM linked_card WHERE account_id = :a ORDER BY linked_at",
                Db.p("a", Auth.accountId()))) {
            Map<String, Object> r = new LinkedHashMap<>(c);
            try {
                r.put("card", zener.card((String) c.get("cardNumber")));
            } catch (ApiException e) {
                r.put("card", null);
                r.put("error", e.getMessage());
            }
            out.add(r);
        }
        return out;
    }

    public record Link(@NotBlank String number, @NotBlank String pin, String label) {}

    @PostMapping("/api/cards")
    public Map<String, Object> link(@Valid @RequestBody Link f) {
        long a = Auth.accountId();
        String number = ZenerClient.digits(f.number());
        if (db.count("SELECT count(*) FROM linked_card WHERE account_id = :a AND card_number = :n", Db.p("a", a, "n", number)) > 0) {
            throw ApiException.conflict("Cette carte est déjà liée à votre compte");
        }
        Map<String, Object> card = zener.verify(number, f.pin());
        if (!List.of("ACTIVE", "BLOQUEE").contains(card.get("status"))) {
            throw new ApiException("CARTE_NON_ACTIVE", "Cette carte n'est pas encore active");
        }
        long id = db.insert("INSERT INTO linked_card (account_id, card_number, label) VALUES (:a, :n, :l)",
                Db.p("a", a, "n", number, "l", f.label() == null || f.label().isBlank() ? null : f.label().trim()));
        Map<String, Object> r = new LinkedHashMap<>(linked(id, a));
        r.put("card", card);
        return r;
    }

    @DeleteMapping("/api/cards/{id}")
    public Map<String, Object> unlink(@PathVariable long id) {
        linked(id, Auth.accountId());
        db.update("DELETE FROM linked_card WHERE id = :id", Db.p("id", id));
        return Map.of("ok", true);
    }

    /** Détail d'une carte et ses derniers mouvements (dépôts, achats, transferts…). */
    @GetMapping("/api/cards/{id}")
    public Map<String, Object> detail(@PathVariable long id, @RequestParam(defaultValue = "30") int limit) {
        Map<String, Object> l = new LinkedHashMap<>(linked(id, Auth.accountId()));
        String n = (String) l.get("cardNumber");
        l.put("card", zener.card(n));
        l.put("movements", zener.movements(n, limit));
        return l;
    }

    public record Pin(@NotBlank String pin, String currentPin) {}

    /** Choix du PIN (carte remise sans PIN) ou changement (avec l'ancien). */
    @PostMapping("/api/cards/{id}/pin")
    public Map<String, Object> pin(@PathVariable long id, @Valid @RequestBody Pin f) {
        Map<String, Object> l = linked(id, Auth.accountId());
        return zener.setPin((String) l.get("cardNumber"), f.pin(), f.currentPin());
    }

    public record Recharge(@Positive long amount, @NotBlank String provider, @NotBlank String phone) {}

    /** Recharge payée en mobile money : la carte est créditée quand le paiement est confirmé. */
    @PostMapping("/api/cards/{id}/recharge")
    public Map<String, Object> recharge(@PathVariable long id, @Valid @RequestBody Recharge f) {
        long a = Auth.accountId();
        Map<String, Object> l = linked(id, a);
        if (f.amount() < 500) {
            throw new ApiException("Recharge de 500 F minimum");
        }
        String n = (String) l.get("cardNumber");
        return payments.create(a, f.provider(), f.phone(), f.amount(), "RECHARGE", id, n, "Recharge ZenCard ···" + n.substring(n.length() - 4));
    }

    /** Paiement de recharge réussi : crédit de la carte au Station Manager (réessayé si celui-ci est injoignable). */
    @EventListener
    public void onPaid(PaymentService.Paid e) {
        if ("RECHARGE".equals(e.purpose())) {
            credit(e.paymentId());
        }
    }

    private void credit(long paymentId) {
        Map<String, Object> p = db.one("SELECT account_id, card_number, amount, provider_ref FROM payment WHERE id = :id", Db.p("id", paymentId));
        try {
            Map<String, Object> r = zener.credit((String) p.get("cardNumber"), ((Number) p.get("amount")).longValue(), (String) p.get("providerRef"));
            db.update("UPDATE payment SET result = CAST(:r AS jsonb) WHERE id = :id", Db.p("id", paymentId, "r", db.toJson(r)));
            boolean waiting = "EN_VALIDATION".equals(r.get("status"));
            notifications.send(((Number) p.get("accountId")).longValue(), "RECHARGE",
                    waiting ? "Recharge en attente de validation" : "Carte rechargée",
                    p.get("amount") + " F" + (waiting ? " : montant élevé, validation par ZENER en cours" : " crédités sur votre ZenCard"), "cards");
        } catch (ApiException ex) {
            log.warn("Recharge {} : crédit de la carte en attente ({})", paymentId, ex.getMessage());
            db.update("UPDATE payment SET result = CAST(:r AS jsonb) WHERE id = :id",
                    Db.p("id", paymentId, "r", db.toJson(Map.of("status", "A_RETENTER", "error", ex.getMessage()))));
        }
    }

    /** Toutes les 30 s : recharges payées dont le crédit n'a pas encore pu être fait. */
    @Scheduled(fixedDelay = 30_000, initialDelay = 20_000)
    public void retryCredits() {
        for (Map<String, Object> p : db.list("""
                \sSELECT id FROM payment WHERE purpose = 'RECHARGE' AND status = 'REUSSI'
                  AND (result IS NULL OR result ->> 'status' = 'A_RETENTER') AND confirmed_at < now() - interval '10 seconds'""")) {
            credit(((Number) p.get("id")).longValue());
        }
    }
}
