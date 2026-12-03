package tg.zener.famili.orders;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.security.Auth;

/** Commandes du client : achats, paniers Bonici / Daba (estimation, commande, suivi, annulation, messages). */
@RestController
public class OrderController {

    static final String SELECT = """
            \sSELECT o.id, o.ref, o.kind, o.mode, o.status, o.card_number, o.items_total, o.delivery_fee, o.total, o.address_label,
                   o.district, o.landmark, o.latitude, o.longitude, o.delivery_phone, o.distance_km, o.eta_minutes,
                   o.created_at + make_interval(mins => COALESCE(o.eta_minutes, 0)) AS estimated_at, o.note, o.beneficiary,
                   o.status_reason, o.created_at, o.updated_at, o.account_id,
                   pl.id AS place_id, pl.name AS place_name, pl.kind AS place_kind, pl.phone AS place_phone, pl.whatsapp AS place_whatsapp,
                   pl.contact_name AS place_contact, pl.latitude AS place_latitude, pl.longitude AS place_longitude,
                   (SELECT string_agg(i.name, ', ' ORDER BY i.id) FROM app_order_item i WHERE i.order_id = o.id) AS summary,
                   (SELECT count(*) FROM order_message m WHERE m.order_id = o.id AND m.sender = 'COMMERCE' AND m.read_at IS NULL) AS unread_messages
            FROM app_order o LEFT JOIN place pl ON pl.id = o.place_id""";

    private final Db db;
    private final OrderService orders;

    public OrderController(Db db, OrderService orders) {
        this.db = db;
        this.orders = orders;
    }

    static Map<String, Object> decorate(Map<String, Object> o) {
        o.put("statusLabel", OrderService.LABELS.getOrDefault((String) o.get("status"), (String) o.get("status")));
        String n = (String) o.get("cardNumber");
        o.put("cardMasked", n == null ? null : "···" + n.substring(Math.max(0, n.length() - 4)));
        return o;
    }

    Map<String, Object> full(long id) {
        Map<String, Object> o = decorate(db.require(SELECT + " WHERE o.id = :id", Db.p("id", id), "Commande introuvable"));
        o.put("items", db.list("""
                \sSELECT id, product_id, name, unit_price, quantity, amount, note FROM app_order_item WHERE order_id = :id ORDER BY id""",
                Db.p("id", id)));
        o.put("history", db.list("SELECT status, note, at FROM order_status_log WHERE order_id = :id ORDER BY at, id", Db.p("id", id)));
        return o;
    }

    private Map<String, Object> own(long id) {
        Map<String, Object> o = full(id);
        if (((Number) o.get("accountId")).longValue() != Auth.accountId()) {
            throw ApiException.notFound("Commande introuvable");
        }
        o.remove("accountId");
        return o;
    }

    public record Purchase(@NotNull Long productId, BigDecimal quantity, Long amount, @NotNull Long cardId, @NotBlank String pin,
                           String beneficiary, String note) {}

    /** Achat du catalogue (fiche produit › Acheter), payé par carte avec le PIN. */
    @PostMapping("/api/orders/purchase")
    public Map<String, Object> purchase(@Valid @RequestBody Purchase f) {
        long id = orders.purchase(Auth.accountId(), f.cardId(), f.pin(), new OrderService.Item(f.productId(), f.quantity(), f.amount(), null),
                f.beneficiary(), f.note());
        return own(id);
    }

    public record Meal(@NotNull Long placeId, @NotEmpty List<OrderService.Item> items, OrderService.Delivery delivery, Long cardId, String pin,
                       String note) {}

    /** Estimation d'un panier Bonici / Daba (récapitulatif avant de commander). */
    @PostMapping("/api/orders/meal/quote")
    public Map<String, Object> quote(@Valid @RequestBody Meal f) {
        return orders.quote(Auth.accountId(), f.placeId(), f.items(), f.delivery());
    }

    /** Commande Bonici / Daba payée par carte, envoyée au restaurant ou à la boutique. */
    @PostMapping("/api/orders/meal")
    public Map<String, Object> meal(@Valid @RequestBody Meal f) {
        if (f.cardId() == null || f.pin() == null || f.pin().isBlank()) {
            throw new ApiException("CARTE_REQUISE", "Choisissez la carte et saisissez son code PIN");
        }
        long id = orders.meal(Auth.accountId(), f.cardId(), f.pin(), f.placeId(), f.items(), f.delivery(), f.note());
        return own(id);
    }

    /** Commandes du client ; kind = ACHAT ou REPAS, active=true : en cours seulement. */
    @GetMapping("/api/orders")
    public List<Map<String, Object>> list(@RequestParam(required = false) String kind, @RequestParam(required = false) Boolean active) {
        return db.list(SELECT + """
                 \sWHERE o.account_id = :a AND (CAST(:k AS text) IS NULL OR o.kind = :k)
                   AND (CAST(:ac AS boolean) IS NULL OR NOT :ac
                        OR o.status IN ('ENVOYEE', 'ACCEPTEE', 'EN_PREPARATION', 'EN_LIVRAISON', 'PRETE'))
                ORDER BY o.created_at DESC LIMIT 100""",
                Db.p("a", Auth.accountId(), "k", kind == null || kind.isBlank() ? null : kind.toUpperCase(), "ac", active))
                .stream().map(o -> {
                    o.remove("accountId");
                    return decorate(o);
                }).toList();
    }

    @GetMapping("/api/orders/{id}")
    public Map<String, Object> get(@PathVariable long id) {
        return own(id);
    }

    public record Cancel(String reason) {}

    /** Annulation tant que le restaurant n'a pas accepté : carte remboursée. */
    @PostMapping("/api/orders/{id}/cancel")
    public Map<String, Object> cancel(@PathVariable long id, @RequestBody(required = false) Cancel f) {
        own(id);
        orders.changeStatus(id, "ANNULEE", f == null || f.reason() == null ? "Annulée par le client" : f.reason(), null, true);
        return own(id);
    }

    // ------------------------------------------------------------------ messages avec le restaurant / la boutique

    @GetMapping("/api/orders/{id}/messages")
    public List<Map<String, Object>> messages(@PathVariable long id) {
        own(id);
        db.update("UPDATE order_message SET read_at = now() WHERE order_id = :id AND sender = 'COMMERCE' AND read_at IS NULL", Db.p("id", id));
        return Messages.list(db, id);
    }

    public record Message(@NotBlank String body) {}

    @PostMapping("/api/orders/{id}/messages")
    public Map<String, Object> send(@PathVariable long id, @Valid @RequestBody Message f) {
        Map<String, Object> o = own(id);
        if (!"REPAS".equals(o.get("kind"))) {
            throw new ApiException("Messages disponibles pour les commandes Bonici et Daba");
        }
        return Messages.post(db, id, "CLIENT", null, f.body());
    }
}
