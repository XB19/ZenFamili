package tg.zener.famili.qr;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.security.SecureRandom;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.common.Notifications;
import tg.zener.famili.common.Settings;
import tg.zener.famili.security.Auth;
import tg.zener.famili.security.Principal;
import tg.zener.famili.zener.ZenerClient;

/**
 * Paiement par QR : la caisse (Oasis, Bonici, Daba) crée une demande avec le montant et affiche son QR
 * (« zenfamili://payer/<code> ») ; le client le scanne (ou saisit le code de 8 caractères), voit l'achat, confirme avec
 * le PIN de sa carte ; la carte est débitée au Station Manager et la caisse voit la demande payée. Expire après
 * qr.expiry_minutes.
 */
@Service
@RestController
public class QrService {

    private static final String ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    static final String SELECT = """
            \sSELECT r.id, r.code, r.amount, r.description, r.items, r.cashier_ref, r.status,
                   CASE r.status WHEN 'EN_ATTENTE' THEN 'En attente du client' WHEN 'PAYEE' THEN 'Payée' WHEN 'EXPIREE' THEN 'Expirée'
                                 ELSE 'Annulée' END AS status_label,
                   r.expires_at, GREATEST(0, CAST(extract(epoch FROM r.expires_at - now()) AS int)) AS seconds_left, r.paid_at, r.created_at,
                   r.card_number, r.account_id, pl.id AS place_id, pl.name AS place_name, pl.kind AS place_kind, pl.city AS place_city,
                   pl.district AS place_district
            FROM payment_request r JOIN place pl ON pl.id = r.place_id""";

    private final Db db;
    private final ZenerClient zener;
    private final Settings settings;
    private final Notifications notifications;

    public QrService(Db db, ZenerClient zener, Settings settings, Notifications notifications) {
        this.db = db;
        this.zener = zener;
        this.settings = settings;
        this.notifications = notifications;
    }

    static String newCode() {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 8; i++) {
            sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }

    public static String payload(String code) {
        return "zenfamili://payer/" + code;
    }

    /** Code lu sur le QR (« zenfamili://payer/ABCD2345 ») ou saisi à la main. */
    static String code(String raw) {
        String c = raw == null ? "" : raw.trim().toUpperCase();
        int slash = c.lastIndexOf('/');
        if (slash >= 0) {
            c = c.substring(slash + 1);
        }
        return c.replaceAll("[^A-Z0-9]", "");
    }

    /** Demande créée par une caisse ou un employé du commerce. */
    public Map<String, Object> create(Principal merchant, long amount, String description, Object items, String cashierRef) {
        if (amount <= 0) {
            throw new ApiException("Montant invalide");
        }
        String code = newCode();
        long id = db.insert("""
                \sINSERT INTO payment_request (code, place_id, merchant_user_id, amount, description, items, cashier_ref, expires_at, charge_uuid)
                VALUES (:c, :p, :u, :a, :d, CAST(:i AS jsonb), :cr, now() + make_interval(mins => CAST(:m AS int)), :uu)""",
                Db.p("c", code, "p", merchant.placeId(), "u", merchant.merchantUserId(), "a", amount, "d", description,
                        "i", items == null ? null : db.toJson(items), "cr", cashierRef, "m", settings.getLong("qr.expiry_minutes", 5),
                        "uu", UUID.randomUUID()));
        return forMerchant(db.require(SELECT + " WHERE r.id = :id", Db.p("id", id), "Demande introuvable"));
    }

    static Map<String, Object> forMerchant(Map<String, Object> r) {
        Map<String, Object> m = new LinkedHashMap<>(r);
        m.remove("accountId");
        m.put("qrPayload", payload((String) r.get("code")));
        String n = (String) r.get("cardNumber");
        m.put("cardNumber", n == null ? null : "···" + n.substring(n.length() - 4));
        return m;
    }

    public Map<String, Object> forPlace(String code, long placeId) {
        return forMerchant(db.require(SELECT + " WHERE r.code = :c AND r.place_id = :p", Db.p("c", code(code), "p", placeId),
                "Demande introuvable"));
    }

    public List<Map<String, Object>> recent(long placeId) {
        return db.list(SELECT + " WHERE r.place_id = :p ORDER BY r.created_at DESC LIMIT 50", Db.p("p", placeId))
                .stream().map(QrService::forMerchant).toList();
    }

    public Map<String, Object> cancel(String code, long placeId) {
        int n = db.update("UPDATE payment_request SET status = 'ANNULEE' WHERE code = :c AND place_id = :p AND status = 'EN_ATTENTE'",
                Db.p("c", code(code), "p", placeId));
        if (n == 0) {
            throw ApiException.conflict("Demande déjà payée, expirée ou annulée");
        }
        return forPlace(code, placeId);
    }

    // ------------------------------------------------------------------ côté client

    /** Ce que le client voit après le scan : marchand, détail, montant, temps restant. */
    @GetMapping("/api/qr/{code}")
    public Map<String, Object> scan(@PathVariable String code) {
        Auth.client();
        Map<String, Object> r = db.require(SELECT + " WHERE r.code = :c", Db.p("c", code(code)), "QR inconnu : vérifiez le code");
        expireIfDue(r);
        Map<String, Object> out = new LinkedHashMap<>(r);
        out.remove("accountId");
        out.remove("cardNumber");
        out.remove("cashierRef");
        return out;
    }

    public record Pay(@NotNull Long cardId, @NotBlank String pin) {}

    /** Confirmation par le client : PIN de la carte, débit au Station Manager. */
    @PostMapping("/api/qr/{code}/pay")
    public Map<String, Object> pay(@PathVariable String code, @Valid @RequestBody Pay f) {
        long a = Auth.accountId();
        String card = db.value("SELECT card_number FROM linked_card WHERE id = :id AND account_id = :a", Db.p("id", f.cardId(), "a", a), String.class);
        if (card == null) {
            throw new ApiException("CARTE_REQUISE", "Une ZenCard est nécessaire pour payer : commandez-en une ou ajoutez la vôtre");
        }
        Map<String, Object> r = db.require(SELECT + " WHERE r.code = :c", Db.p("c", code(code)), "QR inconnu : vérifiez le code");
        expireIfDue(r);
        if (!"EN_ATTENTE".equals(r.get("status"))) {
            throw ApiException.conflict("Cette demande est " + ((String) r.get("statusLabel")).toLowerCase());
        }
        UUID uuid = db.value("SELECT charge_uuid FROM payment_request WHERE id = :id", Db.p("id", r.get("id")), UUID.class);
        long amount = ((Number) r.get("amount")).longValue();
        Map<String, Object> charge = zener.charge(card, uuid, amount, f.pin(), "Paiement QR · " + r.get("placeName")
                + (r.get("description") == null ? "" : " · " + r.get("description")));
        int n = db.update("""
                \sUPDATE payment_request SET status = 'PAYEE', paid_at = now(), account_id = :a, card_number = :c
                WHERE id = :id AND status = 'EN_ATTENTE'""", Db.p("id", r.get("id"), "a", a, "c", card));
        if (n == 0) {
            // annulée ou expirée pendant le paiement : débit rendu
            zener.refund(card, UUID.randomUUID(), uuid, "Demande de paiement QR annulée");
            throw ApiException.conflict("La demande a été annulée par la caisse pendant le paiement : carte remboursée");
        }
        notifications.send(a, "PAIEMENT_QR", "Paiement réussi", amount + " F payés à " + r.get("placeName"), "cards/" + f.cardId());
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("status", "PAYEE");
        out.put("reference", r.get("code"));
        out.put("amount", amount);
        out.put("placeName", r.get("placeName"));
        out.put("paidAt", java.time.Instant.now());
        out.put("balanceAfter", charge.get("balanceAfter"));
        out.put("cardMasked", "···" + card.substring(card.length() - 4));
        return out;
    }

    private void expireIfDue(Map<String, Object> r) {
        if ("EN_ATTENTE".equals(r.get("status")) && ((Number) r.get("secondsLeft")).intValue() <= 0) {
            db.update("UPDATE payment_request SET status = 'EXPIREE' WHERE id = :id AND status = 'EN_ATTENTE'", Db.p("id", r.get("id")));
            r.put("status", "EXPIREE");
            r.put("statusLabel", "Expirée");
        }
    }

    @Scheduled(fixedDelay = 30_000, initialDelay = 30_000)
    public void expire() {
        db.update("UPDATE payment_request SET status = 'EXPIREE' WHERE status = 'EN_ATTENTE' AND expires_at < now()", Map.of());
    }
}
