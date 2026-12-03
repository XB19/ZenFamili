package tg.zener.famili.merchant;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.common.Notifications;
import tg.zener.famili.orders.MerchantOrders;
import tg.zener.famili.qr.QrService;
import tg.zener.famili.security.Auth;
import tg.zener.famili.security.JwtService;
import tg.zener.famili.security.Principal;
import tg.zener.famili.zener.ZenerClient;

/**
 * Côté commerce (restaurants Bonici, boutiques Daba, Oasis, points de vente) : employés connectés, ou caisse
 * authentifiée par sa clé pour les demandes de paiement par QR. Commandes reçues, changement d'état, messages au
 * client, cartes commandées à préparer et à remettre, demandes de paiement par QR.
 */
@RestController
public class MerchantController {

    private final Db db;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final MerchantOrders orders;
    private final QrService qr;
    private final ZenerClient zener;
    private final Notifications notifications;

    public MerchantController(Db db, PasswordEncoder encoder, JwtService jwt, MerchantOrders orders, QrService qr, ZenerClient zener,
                              Notifications notifications) {
        this.db = db;
        this.encoder = encoder;
        this.jwt = jwt;
        this.orders = orders;
        this.qr = qr;
        this.zener = zener;
        this.notifications = notifications;
    }

    public record Login(@NotBlank String email, @NotBlank String password) {}

    @PostMapping("/api/merchant/auth/login")
    public Map<String, Object> login(@Valid @RequestBody Login f) {
        Map<String, Object> u = db.one("""
                \sSELECT u.id, u.password_hash FROM merchant_user u JOIN place pl ON pl.id = u.place_id
                WHERE lower(u.email) = lower(:e) AND u.active AND pl.active""", Db.p("e", f.email().trim()));
        if (u == null || !encoder.matches(f.password(), (String) u.get("passwordHash"))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "IDENTIFIANTS", "Email ou mot de passe incorrect");
        }
        long id = ((Number) u.get("id")).longValue();
        return Map.of("token", jwt.issue(Principal.Kind.COMMERCE, id), "user", me(id));
    }

    private Map<String, Object> me(long userId) {
        return db.require("""
                \sSELECT u.id, u.name, u.email, pl.id AS place_id, pl.code AS place_code, pl.name AS place_name, pl.kind AS place_kind,
                       pl.takes_orders, pl.delivers, pl.card_pickup
                FROM merchant_user u JOIN place pl ON pl.id = u.place_id WHERE u.id = :id""", Db.p("id", userId), "Compte introuvable");
    }

    @GetMapping("/api/merchant/me")
    public Map<String, Object> me() {
        Principal p = Auth.merchant();
        if (p.merchantUserId() == null) {
            return Map.of("placeId", p.placeId(), "name", p.name(), "terminal", true);
        }
        return me(p.id());
    }

    private static Principal staff() {
        Principal p = Auth.merchant();
        if (p.merchantUserId() == null) {
            throw ApiException.forbidden("Réservé aux employés du commerce (pas à la caisse)");
        }
        return p;
    }

    // ------------------------------------------------------------------ commandes Bonici / Daba

    /** Commandes reçues ; active=true (par défaut) : à traiter. */
    @GetMapping("/api/merchant/orders")
    public List<Map<String, Object>> orders(@RequestParam(defaultValue = "true") boolean active) {
        return orders.list(staff().placeId(), active);
    }

    @GetMapping("/api/merchant/orders/{id}")
    public Map<String, Object> order(@PathVariable long id) {
        return orders.get(id, staff().placeId());
    }

    public record Status(@NotBlank String status, String reason) {}

    /** ACCEPTEE, REFUSEE (motif ; carte remboursée), EN_PREPARATION, EN_LIVRAISON, PRETE, LIVREE, RETIREE. */
    @PostMapping("/api/merchant/orders/{id}/status")
    public Map<String, Object> status(@PathVariable long id, @Valid @RequestBody Status f) {
        Principal p = staff();
        orders.get(id, p.placeId());
        orders.changeStatus(id, f.status().toUpperCase(), f.reason(), p.id());
        return orders.get(id, p.placeId());
    }

    @GetMapping("/api/merchant/orders/{id}/messages")
    public List<Map<String, Object>> messages(@PathVariable long id) {
        return orders.messages(id, staff().placeId());
    }

    public record Message(@NotBlank String body) {}

    @PostMapping("/api/merchant/orders/{id}/messages")
    public Map<String, Object> send(@PathVariable long id, @Valid @RequestBody Message f) {
        Principal p = staff();
        return orders.send(id, p.placeId(), p.id(), f.body());
    }

    // ------------------------------------------------------------------ cartes commandées (points de retrait)

    private static final String CARD_ORDERS = """
            \sSELECT o.id, o.ref, o.card_type, o.price, o.deposit, o.holder_name, o.holder_phone, o.id_doc_type, o.id_doc_number, o.status,
                   o.card_number, o.created_at, o.paid_at, o.ready_at, o.picked_up_at
            FROM card_order o""";

    @GetMapping("/api/merchant/card-orders")
    public List<Map<String, Object>> cardOrders(@RequestParam(defaultValue = "true") boolean active) {
        return db.list(CARD_ORDERS + """
                 \sWHERE o.pickup_place_id = :p AND (NOT :ac OR o.status IN ('PAYEE', 'EN_PREPARATION', 'PRETE'))
                ORDER BY o.created_at DESC LIMIT 100""", Db.p("p", staff().placeId(), "ac", active));
    }

    @PostMapping("/api/merchant/card-orders/{id}/prepare")
    public Map<String, Object> prepare(@PathVariable long id) {
        return cardStatus(id, "PAYEE", "EN_PREPARATION", null);
    }

    /** Carte prête : le client reçoit une notification avec son code de retrait (affiché dans l'application). */
    @PostMapping("/api/merchant/card-orders/{id}/ready")
    public Map<String, Object> ready(@PathVariable long id) {
        Map<String, Object> o = cardStatus(id, "EN_PREPARATION", "PRETE", "ready_at");
        Map<String, Object> full = db.one("SELECT account_id, ref FROM card_order WHERE id = :id", Db.p("id", id));
        notifications.send(((Number) full.get("accountId")).longValue(), "CARTE_PRETE", "Votre ZenCard est prête",
                full.get("ref") + " : présentez votre code de retrait et votre pièce d'identité au comptoir.", "card-orders/" + id);
        return o;
    }

    private Map<String, Object> cardStatus(long id, String from, String to, String stampColumn) {
        Principal p = staff();
        int n = db.update("UPDATE card_order SET status = :to" + (stampColumn == null ? "" : ", " + stampColumn + " = now()")
                + " WHERE id = :id AND pickup_place_id = :p AND status = :from", Db.p("id", id, "p", p.placeId(), "from", from, "to", to));
        if (n == 0) {
            throw ApiException.conflict("Commande de carte introuvable ou pas dans le bon état");
        }
        return db.one(CARD_ORDERS + " WHERE o.id = :id", Db.p("id", id));
    }

    public record Handover(String ref, @NotBlank String pickupCode, @NotBlank String cardNumber) {}

    /**
     * Remise au comptoir : code de retrait (ou son QR) + pièce d'identité vérifiés par l'employé, carte activée du stock
     * attribuée au client au Station Manager, puis liée à son compte. Le client choisit ensuite son PIN dans l'application.
     */
    @PostMapping("/api/merchant/card-orders/handover")
    @Transactional
    public Map<String, Object> handover(@Valid @RequestBody Handover f) {
        Principal p = staff();
        String code = f.pickupCode().replaceAll("^.*/", "").trim();
        Map<String, Object> o = db.one("""
                \sSELECT o.id, o.ref, o.account_id, o.card_type, o.deposit, o.holder_name, o.holder_phone, o.id_doc_type, o.id_doc_number,
                       o.status, py.provider_ref
                FROM card_order o LEFT JOIN payment py ON py.id = o.payment_id
                WHERE o.pickup_place_id = :p AND o.pickup_code = :c AND (CAST(:r AS text) IS NULL OR o.ref = :r) FOR UPDATE OF o""",
                Db.p("p", p.placeId(), "c", code, "r", f.ref() == null || f.ref().isBlank() ? null : f.ref().trim()));
        if (o == null) {
            throw ApiException.notFound("Aucune commande de carte avec ce code de retrait ici");
        }
        if (!"PRETE".equals(o.get("status"))) {
            throw ApiException.conflict("La commande " + o.get("ref") + " n'est pas prête au retrait");
        }
        Map<String, Object> holder = new LinkedHashMap<>();
        holder.put("name", o.get("holderName"));
        holder.put("phone", o.get("holderPhone"));
        holder.put("idDocType", o.get("idDocType"));
        holder.put("idDocNumber", o.get("idDocNumber"));
        String number = ZenerClient.digits(f.cardNumber());
        Map<String, Object> card = zener.issue(number, (String) o.get("cardType"), holder, ((Number) o.get("deposit")).longValue(),
                o.get("providerRef") == null ? (String) o.get("ref") : (String) o.get("providerRef"));
        long account = ((Number) o.get("accountId")).longValue();
        db.update("""
                \sUPDATE card_order SET status = 'RETIREE', card_number = :n, handed_by = :u, picked_up_at = now() WHERE id = :id""",
                Db.p("id", o.get("id"), "n", number, "u", p.id()));
        db.update("""
                \sINSERT INTO linked_card (account_id, card_number, label) VALUES (:a, :n, 'Ma ZenCard') ON CONFLICT DO NOTHING""",
                Db.p("a", account, "n", number));
        notifications.send(account, "CARTE_REMISE", "ZenCard remise", "Votre carte est liée à votre compte : choisissez son code PIN.", "cards");
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("order", db.one(CARD_ORDERS + " WHERE o.id = :id", Db.p("id", o.get("id"))));
        r.put("card", card);
        return r;
    }

    // ------------------------------------------------------------------ paiement par QR (caisse)

    public record PaymentRequest(@Positive long amount, String description, Object items, String cashierRef) {}

    /** Demande de paiement : la caisse affiche le QR (qrPayload) et le code de 8 caractères. */
    @PostMapping("/api/merchant/payment-requests")
    public Map<String, Object> createRequest(@Valid @RequestBody PaymentRequest f) {
        return qr.create(Auth.merchant(), f.amount(), f.description(), f.items(), f.cashierRef());
    }

    /** État d'une demande (la caisse attend « PAYEE »). */
    @GetMapping("/api/merchant/payment-requests/{code}")
    public Map<String, Object> request(@PathVariable String code) {
        return qr.forPlace(code, Auth.merchant().placeId());
    }

    @GetMapping("/api/merchant/payment-requests")
    public List<Map<String, Object>> requests() {
        return qr.recent(Auth.merchant().placeId());
    }

    @PostMapping("/api/merchant/payment-requests/{code}/cancel")
    public Map<String, Object> cancelRequest(@PathVariable String code) {
        return qr.cancel(code, Auth.merchant().placeId());
    }
}
