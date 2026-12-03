package tg.zener.famili.cards;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.security.SecureRandom;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.common.Notifications;
import tg.zener.famili.common.Settings;
import tg.zener.famili.payments.PaymentService;
import tg.zener.famili.security.Auth;
import tg.zener.famili.zener.ZenerClient;

/**
 * Commande de ZenCard par un client qui n'en a pas : type et prix venant du Station Manager, payée en mobile money,
 * retirée au point choisi (Oasis, point de vente) avec un code de retrait et une pièce d'identité.
 * Payée → En préparation → Prête au retrait → Retirée (carte liée au compte) ; annulable tant qu'elle n'est pas préparée.
 */
@RestController
public class CardOrderController {

    static final String SELECT = """
            \sSELECT o.id, o.ref, o.card_type, o.price, o.deposit, o.price + o.deposit AS total, o.holder_name, o.holder_phone,
                   o.id_doc_type, o.id_doc_number, o.status,
                   CASE o.status WHEN 'A_PAYER' THEN 'À payer' WHEN 'PAYEE' THEN 'Payée' WHEN 'EN_PREPARATION' THEN 'En préparation'
                                 WHEN 'PRETE' THEN 'Prête au retrait' WHEN 'RETIREE' THEN 'Retirée' ELSE 'Annulée' END AS status_label,
                   o.pickup_code, o.payment_id, o.card_number, o.cancel_reason, o.created_at, o.paid_at, o.ready_at, o.picked_up_at,
                   o.cancelled_at, o.account_id, pl.id AS place_id, pl.name AS place_name, pl.city AS place_city,
                   pl.district AS place_district, pl.latitude AS place_latitude, pl.longitude AS place_longitude,
                   pl.phone AS place_phone, pl.opening_hours AS place_hours
            FROM card_order o JOIN place pl ON pl.id = o.pickup_place_id""";

    private static final SecureRandom RANDOM = new SecureRandom();

    private final Db db;
    private final ZenerClient zener;
    private final PaymentService payments;
    private final Notifications notifications;
    private final Settings settings;

    public CardOrderController(Db db, ZenerClient zener, PaymentService payments, Notifications notifications, Settings settings) {
        this.db = db;
        this.zener = zener;
        this.payments = payments;
        this.notifications = notifications;
        this.settings = settings;
    }

    /** Commande vue par le client : le code de retrait n'apparaît qu'une fois la carte prête. */
    static Map<String, Object> forClient(Map<String, Object> o) {
        Map<String, Object> r = new LinkedHashMap<>(o);
        r.remove("accountId");
        if ("PRETE".equals(o.get("status"))) {
            r.put("pickupQr", "zenfamili://retrait/" + o.get("ref") + "/" + o.get("pickupCode"));
        } else {
            r.remove("pickupCode");
        }
        return r;
    }

    private Map<String, Object> own(long id) {
        Map<String, Object> o = db.require(SELECT + " WHERE o.id = :id AND o.account_id = :a", Db.p("id", id, "a", Auth.accountId()),
                "Commande introuvable");
        return o;
    }

    /** Types de carte vendus, avec prix et dépôt (carte Club), venant du Station Manager. */
    @GetMapping("/api/card-orders/types")
    public List<Map<String, Object>> types() {
        return zener.cardTypes();
    }

    public record Order(@NotBlank String typeCode, @NotBlank String holderName, @NotBlank String holderPhone, @NotBlank String idDocType,
                        @NotBlank String idDocNumber, @NotNull Long pickupPlaceId, @NotBlank String provider, @NotBlank String phone) {}

    @PostMapping("/api/card-orders")
    @Transactional
    public Map<String, Object> create(@Valid @RequestBody Order f) {
        long a = Auth.accountId();
        if (db.count("SELECT count(*) FROM card_order WHERE account_id = :a AND status IN ('PAYEE', 'EN_PREPARATION', 'PRETE')",
                Db.p("a", a)) > 0) {
            throw ApiException.conflict("Vous avez déjà une carte commandée en cours");
        }
        Map<String, Object> type = zener.cardTypes().stream().filter(t -> f.typeCode().equalsIgnoreCase((String) t.get("code"))).findFirst()
                .orElseThrow(() -> new ApiException("Type de carte inconnu : " + f.typeCode()));
        Map<String, Object> place = db.one("SELECT id, name FROM place WHERE id = :id AND active AND card_pickup", Db.p("id", f.pickupPlaceId()));
        if (place == null) {
            throw new ApiException("Ce lieu ne remet pas les ZenCards");
        }
        long price = ((Number) type.get("price")).longValue();
        long deposit = type.get("deposit") == null ? 0 : ((Number) type.get("deposit")).longValue();
        String ref = "ZC-" + Year.now() + "-" + db.sum("SELECT nextval('ref_card_order_seq')", Map.of());
        long id = db.insert("""
                \sINSERT INTO card_order (ref, account_id, card_type, price, deposit, holder_name, holder_phone, id_doc_type, id_doc_number,
                                        pickup_place_id, pickup_code)
                VALUES (:r, :a, :t, :p, :d, :hn, :hp, :dt, :dn, :pl, :c)""",
                Db.p("r", ref, "a", a, "t", type.get("code"), "p", price, "d", deposit, "hn", f.holderName().trim(),
                        "hp", tg.zener.famili.accounts.OtpService.phone(f.holderPhone()), "dt", f.idDocType().trim(),
                        "dn", f.idDocNumber().trim(), "pl", f.pickupPlaceId(), "c", String.format("%06d", RANDOM.nextInt(1_000_000))));
        return pay(id, f.provider(), f.phone());
    }

    public record Pay(@NotBlank String provider, @NotBlank String phone) {}

    /** Nouveau paiement d'une commande à payer (paiement précédent refusé ou expiré). */
    @PostMapping("/api/card-orders/{id}/pay")
    public Map<String, Object> retry(@PathVariable long id, @Valid @RequestBody Pay f) {
        Map<String, Object> o = own(id);
        if (!"A_PAYER".equals(o.get("status"))) {
            throw ApiException.conflict("Cette commande n'est plus à payer");
        }
        return pay(id, f.provider(), f.phone());
    }

    private Map<String, Object> pay(long id, String provider, String phone) {
        Map<String, Object> o = db.require(SELECT + " WHERE o.id = :id", Db.p("id", id), "Commande introuvable");
        long total = ((Number) o.get("total")).longValue();
        Map<String, Object> p = payments.create(((Number) o.get("accountId")).longValue(), provider, phone, total, "COMMANDE_CARTE", id, null,
                "ZenCard " + o.get("cardType") + " " + o.get("ref"));
        db.update("UPDATE card_order SET payment_id = :p WHERE id = :id", Db.p("id", id, "p", p.get("id")));
        p.remove("accountId");
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("order", forClient(db.require(SELECT + " WHERE o.id = :id", Db.p("id", id), "Commande introuvable")));
        r.put("payment", p);
        return r;
    }

    @EventListener
    public void onPaid(PaymentService.Paid e) {
        if (!"COMMANDE_CARTE".equals(e.purpose()) || e.purposeId() == null) {
            return;
        }
        Map<String, Object> o = db.one("""
                \sUPDATE card_order SET status = 'PAYEE', paid_at = now(), payment_id = :p WHERE id = :id AND status = 'A_PAYER'
                RETURNING account_id, ref""", Db.p("id", e.purposeId(), "p", e.paymentId()));
        if (o == null) {
            payments.refund(e.paymentId()); // commande annulée entre-temps : paiement rendu
            return;
        }
        notifications.send(((Number) o.get("accountId")).longValue(), "CARTE_COMMANDE", "Commande de carte payée",
                o.get("ref") + " : votre ZenCard est en préparation, vous serez prévenu quand elle sera prête au retrait.",
                "card-orders/" + e.purposeId());
    }

    @GetMapping("/api/card-orders")
    public List<Map<String, Object>> list() {
        return db.list(SELECT + " WHERE o.account_id = :a ORDER BY o.created_at DESC", Db.p("a", Auth.accountId()))
                .stream().map(CardOrderController::forClient).toList();
    }

    @GetMapping("/api/card-orders/{id}")
    public Map<String, Object> get(@PathVariable long id) {
        return forClient(own(id));
    }

    public record Cancel(String reason) {}

    /** Annulation tant que la carte n'est pas préparée ; une commande payée est remboursée sur le même numéro. */
    @PostMapping("/api/card-orders/{id}/cancel")
    @Transactional
    public Map<String, Object> cancel(@PathVariable long id, @RequestBody(required = false) Cancel f) {
        Map<String, Object> o = own(id);
        if (!List.of("A_PAYER", "PAYEE").contains(o.get("status"))) {
            throw ApiException.conflict("La carte est déjà en préparation : contactez le point de retrait");
        }
        db.update("UPDATE card_order SET status = 'ANNULEE', cancelled_at = now(), cancel_reason = :r WHERE id = :id",
                Db.p("id", id, "r", f == null || f.reason() == null ? "Annulée par le client" : f.reason()));
        if ("PAYEE".equals(o.get("status")) && o.get("paymentId") != null) {
            payments.refund(((Number) o.get("paymentId")).longValue());
        }
        return get(id);
    }

    /** Toutes les heures : commandes jamais payées après card_order.unpaid_hours, annulées. */
    @Scheduled(fixedDelay = 3_600_000, initialDelay = 60_000)
    public void expireUnpaid() {
        db.update("""
                \sUPDATE card_order SET status = 'ANNULEE', cancelled_at = now(), cancel_reason = 'Non payée'
                WHERE status = 'A_PAYER' AND created_at < now() - make_interval(hours => CAST(:h AS int))""",
                Db.p("h", settings.getLong("card_order.unpaid_hours", 24)));
    }
}
