package tg.zener.famili.orders;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Year;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import tg.zener.famili.catalog.Geo;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.common.Notifications;
import tg.zener.famili.common.Settings;
import tg.zener.famili.zener.ZenerClient;

/**
 * Commandes payées par ZenCard : achats du catalogue (carburant, téléphones…) et paniers Bonici / Daba envoyés au
 * restaurant ou à la boutique, en livraison ou à retirer. La carte est débitée au Station Manager à la commande ;
 * une commande refusée ou annulée est remboursée sur la carte.
 */
@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    public record Item(Long productId, BigDecimal quantity, Long amount, String note) {}

    public record Delivery(String mode, Long addressId, String label, String district, String landmark, Double latitude, Double longitude,
                           String phone) {}

    /** Transitions permises côté commerce (l'annulation par le client se fait tant que la commande est « envoyée »). */
    static final Map<String, List<String>> NEXT = Map.of(
            "ENVOYEE", List.of("ACCEPTEE", "REFUSEE"),
            "ACCEPTEE", List.of("EN_PREPARATION", "REFUSEE"),
            "EN_PREPARATION", List.of("EN_LIVRAISON", "PRETE"),
            "EN_LIVRAISON", List.of("LIVREE"),
            "PRETE", List.of("RETIREE"));

    static final Map<String, String> LABELS = Map.ofEntries(Map.entry("PAYEE", "Payée"), Map.entry("ENVOYEE", "Envoyée"),
            Map.entry("ACCEPTEE", "Acceptée"), Map.entry("EN_PREPARATION", "En préparation"), Map.entry("EN_LIVRAISON", "En livraison"),
            Map.entry("PRETE", "Prête au retrait"), Map.entry("LIVREE", "Livrée"), Map.entry("RETIREE", "Retirée"),
            Map.entry("REFUSEE", "Refusée"), Map.entry("ANNULEE", "Annulée"));

    private final Db db;
    private final ZenerClient zener;
    private final Settings settings;
    private final Notifications notifications;

    public OrderService(Db db, ZenerClient zener, Settings settings, Notifications notifications) {
        this.db = db;
        this.zener = zener;
        this.settings = settings;
        this.notifications = notifications;
    }

    /** Lignes chiffrées : prix du catalogue, ou montant saisi pour un produit à montant libre. */
    private List<Map<String, Object>> price(List<Item> items, String flow, String placeKind) {
        return price(items, flow, placeKind, null);
    }

    /** placeCode : restaurant ou boutique de la commande (refuse un produit qui n'y est pas servi). */
    private List<Map<String, Object>> price(List<Item> items, String flow, String placeKind, String placeCode) {
        if (items == null || items.isEmpty()) {
            throw new ApiException("PANIER_VIDE", "Panier vide");
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (Item i : items) {
            Map<String, Object> p = db.require("""
                    \sSELECT p.id, CASE WHEN p.variant IS NULL THEN p.name ELSE p.name || ' · ' || p.variant END AS name, p.price,
                           p.variable_price, p.unit, p.place_codes, c.flow, c.place_kind,
                           EXISTS (SELECT 1 FROM product v WHERE v.parent_id = p.id AND v.active) AS has_variants,
                           (SELECT pp.place_codes FROM product pp WHERE pp.id = p.parent_id) AS parent_place_codes
                    FROM product p JOIN category c ON c.id = p.category_id
                    WHERE p.id = :id AND p.active AND c.active""", Db.p("id", i.productId()), "Produit introuvable : " + i.productId());
            if (Boolean.TRUE.equals(p.get("hasVariants"))) {
                throw new ApiException("VARIANTE_REQUISE", "Choisissez la taille ou le parfum de " + p.get("name"));
            }
            @SuppressWarnings("unchecked")
            List<String> served = (List<String>) (p.get("placeCodes") != null ? p.get("placeCodes") : p.get("parentPlaceCodes"));
            if (placeCode != null && served != null && !served.contains(placeCode)) {
                throw new ApiException("PRODUIT_NON_SERVI", p.get("name") + " n'est pas servi dans ce restaurant");
            }
            if (!flow.equals(p.get("flow")) || placeKind != null && !placeKind.equals(p.get("placeKind"))) {
                throw new ApiException("PRODUIT_HORS_COMMANDE", p.get("name") + " ne peut pas être commandé ici");
            }
            BigDecimal q = i.quantity() == null ? BigDecimal.ONE : i.quantity();
            if (q.signum() <= 0 || p.get("unit") == null && q.stripTrailingZeros().scale() > 0) {
                throw new ApiException("Quantité invalide pour " + p.get("name"));
            }
            long unit;
            if (Boolean.TRUE.equals(p.get("variablePrice"))) {
                if (i.amount() == null || i.amount() <= 0) {
                    throw new ApiException("MONTANT_REQUIS", "Saisissez le montant pour " + p.get("name"));
                }
                unit = i.amount();
            } else {
                unit = ((Number) p.get("price")).longValue();
            }
            Map<String, Object> line = new LinkedHashMap<>();
            line.put("productId", p.get("id"));
            line.put("name", p.get("name"));
            line.put("unitPrice", unit);
            line.put("quantity", q);
            line.put("amount", q.multiply(BigDecimal.valueOf(unit)).setScale(0, RoundingMode.HALF_UP).longValue());
            line.put("note", i.note() == null || i.note().isBlank() ? null : i.note().trim());
            out.add(line);
        }
        return out;
    }

    /** Estimation d'une commande Bonici / Daba : lignes, distance, frais de livraison indicatifs, délai. */
    public Map<String, Object> quote(long accountId, long placeId, List<Item> items, Delivery d) {
        Map<String, Object> place = db.require("""
                \sSELECT id, code, name, kind, latitude, longitude, takes_orders, delivers, phone, contact_name FROM place WHERE id = :id AND active""",
                Db.p("id", placeId), "Restaurant ou boutique introuvable");
        if (!Boolean.TRUE.equals(place.get("takesOrders"))) {
            throw new ApiException("Ce lieu ne prend pas les commandes dans l'application");
        }
        List<Map<String, Object>> lines = price(items, "REPAS", (String) place.get("kind"), (String) place.get("code"));
        long itemsTotal = lines.stream().mapToLong(l -> (Long) l.get("amount")).sum();
        String mode = d == null || d.mode() == null ? "RETRAIT" : d.mode().toUpperCase();
        if (!List.of("LIVRAISON", "RETRAIT").contains(mode)) {
            throw new ApiException("Mode : LIVRAISON ou RETRAIT");
        }
        Map<String, Object> r = new LinkedHashMap<>();
        long prep = settings.getLong("delivery.prep_minutes", 20);
        long fee = 0;
        Integer eta = (int) prep;
        Map<String, Object> address = null;
        Double km = null;
        if ("LIVRAISON".equals(mode)) {
            if (!Boolean.TRUE.equals(place.get("delivers"))) {
                throw new ApiException("Ce lieu ne livre pas : choisissez le retrait sur place");
            }
            address = address(accountId, d);
            km = Geo.km(((Number) place.get("latitude")).doubleValue(), ((Number) place.get("longitude")).doubleValue(),
                    ((Number) address.get("latitude")).doubleValue(), ((Number) address.get("longitude")).doubleValue());
            if (km > settings.getLong("delivery.max_km", 15)) {
                throw new ApiException("TROP_LOIN", String.format(java.util.Locale.FRANCE, "Adresse à %.1f km : trop loin pour une livraison", km));
            }
            long raw = settings.getLong("delivery.base_fee", 500) + Math.round(settings.getLong("delivery.fee_per_km", 150) * km);
            fee = (long) Math.ceil(raw / 50.0) * 50;
            eta = (int) (prep + Math.ceil(km / settings.getLong("delivery.speed_kmh", 20) * 60));
        }
        r.put("place", place);
        r.put("mode", mode);
        r.put("items", lines);
        r.put("itemsTotal", itemsTotal);
        r.put("deliveryFee", fee);
        r.put("total", itemsTotal + fee);
        r.put("distanceKm", km == null ? null : BigDecimal.valueOf(km).setScale(2, RoundingMode.HALF_UP));
        r.put("etaMinutes", eta);
        r.put("address", address);
        r.put("estimateNote", "Estimation : délai et frais confirmés par le restaurant ou la boutique");
        return r;
    }

    /** Adresse de livraison : une adresse enregistrée du client, ou une adresse donnée (position obligatoire). */
    private Map<String, Object> address(long accountId, Delivery d) {
        if (d.addressId() != null) {
            return db.require("""
                    \sSELECT label, district, landmark, latitude, longitude, phone FROM address WHERE id = :id AND account_id = :a""",
                    Db.p("id", d.addressId(), "a", accountId), "Adresse introuvable");
        }
        if (d.latitude() == null || d.longitude() == null) {
            throw new ApiException("ADRESSE_REQUISE", "Adresse de livraison requise (position sur la carte)");
        }
        Map<String, Object> a = new LinkedHashMap<>();
        a.put("label", d.label() == null ? "Adresse de livraison" : d.label());
        a.put("district", d.district());
        a.put("landmark", d.landmark());
        a.put("latitude", BigDecimal.valueOf(d.latitude()));
        a.put("longitude", BigDecimal.valueOf(d.longitude()));
        a.put("phone", d.phone());
        return a;
    }

    private String ref() {
        return "CMD-" + Year.now() + "-" + db.sum("SELECT nextval('ref_order_seq')", Map.of());
    }

    private String cardNumber(long accountId, long cardId) {
        String n = db.value("SELECT card_number FROM linked_card WHERE id = :id AND account_id = :a", Db.p("id", cardId, "a", accountId), String.class);
        if (n == null) {
            throw new ApiException("CARTE_REQUISE", "Une ZenCard est nécessaire pour payer : commandez-en une ou ajoutez la vôtre");
        }
        return n;
    }

    /** Achat du catalogue (carburant, téléphones…) payé par carte. */
    public long purchase(long accountId, long cardId, String pin, Item item, String beneficiary, String note) {
        String card = cardNumber(accountId, cardId);
        Map<String, Object> line = price(List.of(item), "ACHAT", null).get(0);
        long total = (Long) line.get("amount");
        UUID uuid = UUID.randomUUID();
        String ref = ref();
        zener.charge(card, uuid, total, pin, "Achat " + ref + " · " + line.get("name"));
        try {
            long id = insertOrder(accountId, ref, "ACHAT", null, null, "PAYEE", card, total, 0, null, null, null, note, beneficiary, uuid);
            insertLine(id, line);
            log(id, "PAYEE", null, null);
            return id;
        } catch (RuntimeException e) {
            refundQuietly(card, uuid, "Enregistrement de l'achat impossible");
            throw e;
        }
    }

    /** Commande Bonici / Daba payée par carte et envoyée au restaurant ou à la boutique. */
    public long meal(long accountId, long cardId, String pin, long placeId, List<Item> items, Delivery d, String note) {
        String card = cardNumber(accountId, cardId);
        Map<String, Object> q = quote(accountId, placeId, items, d);
        long total = (Long) q.get("total");
        UUID uuid = UUID.randomUUID();
        String ref = ref();
        @SuppressWarnings("unchecked")
        Map<String, Object> place = (Map<String, Object>) q.get("place");
        zener.charge(card, uuid, total, pin, "Commande " + ref + " · " + place.get("name"));
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> a = (Map<String, Object>) q.get("address");
            long id = insertOrder(accountId, ref, "REPAS", placeId, (String) q.get("mode"), "ENVOYEE", card, (Long) q.get("itemsTotal"),
                    (Long) q.get("deliveryFee"), a, (BigDecimal) q.get("distanceKm"), (Integer) q.get("etaMinutes"), note, null, uuid);
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> lines = (List<Map<String, Object>>) q.get("items");
            lines.forEach(l -> insertLine(id, l));
            log(id, "ENVOYEE", null, null);
            return id;
        } catch (RuntimeException e) {
            refundQuietly(card, uuid, "Enregistrement de la commande impossible");
            throw e;
        }
    }

    private long insertOrder(long accountId, String ref, String kind, Long placeId, String mode, String status, String card, long itemsTotal,
                             long fee, Map<String, Object> a, BigDecimal km, Integer eta, String note, String beneficiary, UUID uuid) {
        return db.insert("""
                \sINSERT INTO app_order (ref, account_id, kind, place_id, mode, status, card_number, items_total, delivery_fee, total,
                                       address_label, district, landmark, latitude, longitude, delivery_phone, distance_km, eta_minutes,
                                       note, beneficiary, charge_uuid)
                VALUES (:ref, :a, :k, :pl, :m, :st, :c, :it, :f, :t, :al, :di, :lm, :lat, :lng, :ph, :km, :eta, :n, :b, :u)""",
                Db.p("ref", ref, "a", accountId, "k", kind, "pl", placeId, "m", mode, "st", status, "c", card, "it", itemsTotal, "f", fee,
                        "t", itemsTotal + fee, "al", a == null ? null : a.get("label"), "di", a == null ? null : a.get("district"),
                        "lm", a == null ? null : a.get("landmark"), "lat", a == null ? null : a.get("latitude"),
                        "lng", a == null ? null : a.get("longitude"), "ph", a == null ? null : a.get("phone"), "km", km, "eta", eta,
                        "n", note == null || note.isBlank() ? null : note.trim(), "b", beneficiary == null || beneficiary.isBlank() ? null : beneficiary.trim(),
                        "u", uuid));
    }

    private void insertLine(long orderId, Map<String, Object> l) {
        db.update("""
                \sINSERT INTO app_order_item (order_id, product_id, name, unit_price, quantity, amount, note)
                VALUES (:o, :p, :n, :u, :q, :a, :no)""",
                Db.p("o", orderId, "p", l.get("productId"), "n", l.get("name"), "u", l.get("unitPrice"), "q", l.get("quantity"),
                        "a", l.get("amount"), "no", l.get("note")));
    }

    void log(long orderId, String status, String note, Long merchantUserId) {
        db.update("INSERT INTO order_status_log (order_id, status, note, merchant_user_id) VALUES (:o, :s, :n, :m)",
                Db.p("o", orderId, "s", status, "n", note, "m", merchantUserId));
    }

    private void refundQuietly(String card, UUID original, String reason) {
        try {
            zener.refund(card, UUID.randomUUID(), original, reason);
        } catch (RuntimeException e) {
            log.error("Remboursement impossible du débit {} : {}", original, e.getMessage());
        }
    }

    /**
     * Changement d'état : par le commerce (transitions NEXT) ou annulation par le client (« envoyée » seulement).
     * Refusée ou annulée : la carte est remboursée.
     */
    public void changeStatus(long orderId, String status, String reason, Long merchantUserId, boolean byClient) {
        Map<String, Object> o = db.require("""
                \sSELECT id, ref, account_id, status, card_number, charge_uuid, mode FROM app_order WHERE id = :id AND kind = 'REPAS' FOR UPDATE""",
                Db.p("id", orderId), "Commande introuvable");
        String current = (String) o.get("status");
        boolean ok = byClient ? "ENVOYEE".equals(current) && "ANNULEE".equals(status)
                : NEXT.getOrDefault(current, List.of()).contains(status);
        if (!ok) {
            throw ApiException.conflict(byClient ? "La commande est déjà acceptée par le restaurant : contactez-le"
                    : "Passage impossible de « " + LABELS.get(current) + " » à « " + LABELS.getOrDefault(status, status) + " »");
        }
        if ("EN_LIVRAISON".equals(status) && !"LIVRAISON".equals(o.get("mode")) || "PRETE".equals(status) && !"RETRAIT".equals(o.get("mode"))) {
            throw ApiException.conflict("Cette commande est " + ("LIVRAISON".equals(o.get("mode")) ? "à livrer" : "à retirer sur place"));
        }
        if (("REFUSEE".equals(status) || "ANNULEE".equals(status)) && (reason == null || reason.isBlank()) && !byClient) {
            throw new ApiException("MOTIF_REQUIS", "Motif requis");
        }
        UUID refund = null;
        if ("REFUSEE".equals(status) || "ANNULEE".equals(status)) {
            refund = UUID.randomUUID();
            zener.refund((String) o.get("cardNumber"), refund, (UUID) o.get("chargeUuid"),
                    ("REFUSEE".equals(status) ? "Commande refusée " : "Commande annulée ") + o.get("ref"));
        }
        db.update("""
                \sUPDATE app_order SET status = :s, status_reason = COALESCE(:r, status_reason), refund_uuid = COALESCE(:ru, refund_uuid),
                       updated_at = now() WHERE id = :id""",
                Db.p("id", orderId, "s", status, "r", reason == null || reason.isBlank() ? null : reason.trim(), "ru", refund));
        log(orderId, status, reason, merchantUserId);
        long account = ((Number) o.get("accountId")).longValue();
        String title = switch (status) {
            case "ACCEPTEE" -> "Commande acceptée";
            case "EN_PREPARATION" -> "Commande en préparation";
            case "EN_LIVRAISON" -> "Commande en route";
            case "PRETE" -> "Commande prête au retrait";
            case "LIVREE" -> "Commande livrée";
            case "RETIREE" -> "Commande retirée";
            case "REFUSEE" -> "Commande refusée : carte remboursée";
            default -> "Commande annulée : carte remboursée";
        };
        if (!byClient) {
            notifications.send(account, "COMMANDE", title, o.get("ref") + (reason == null || reason.isBlank() ? "" : " · " + reason.trim()),
                    "orders/" + orderId);
        }
    }
}
