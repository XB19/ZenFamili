package tg.zener.famili.orders;

import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.common.Notifications;

/** Commandes Bonici / Daba vues par le restaurant ou la boutique qui les reçoit. */
@Service
public class MerchantOrders {

    private final Db db;
    private final OrderService orders;
    private final OrderController view;
    private final Notifications notifications;

    public MerchantOrders(Db db, OrderService orders, OrderController view, Notifications notifications) {
        this.db = db;
        this.orders = orders;
        this.view = view;
        this.notifications = notifications;
    }

    public List<Map<String, Object>> list(long placeId, boolean active) {
        return db.list(OrderController.SELECT.replace("o.card_number,", "") + """
                 \sWHERE o.place_id = :p AND o.kind = 'REPAS'
                   AND (NOT :ac OR o.status IN ('ENVOYEE', 'ACCEPTEE', 'EN_PREPARATION', 'EN_LIVRAISON', 'PRETE'))
                ORDER BY o.created_at DESC LIMIT 100""", Db.p("p", placeId, "ac", active)).stream().map(o -> {
            o.remove("accountId");
            o.put("statusLabel", OrderService.LABELS.getOrDefault((String) o.get("status"), (String) o.get("status")));
            o.put("next", OrderService.NEXT.getOrDefault((String) o.get("status"), List.of()));
            return o;
        }).toList();
    }

    /** Commande du lieu, avec le client (nom, téléphone) pour la livraison. */
    public Map<String, Object> get(long id, long placeId) {
        Map<String, Object> o = view.full(id);
        if (o.get("placeId") == null || ((Number) o.get("placeId")).longValue() != placeId) {
            throw ApiException.notFound("Commande introuvable");
        }
        o.put("customer", db.one("""
                \sSELECT first_name || ' ' || last_name AS name, phone FROM account WHERE id = :a""", Db.p("a", o.get("accountId"))));
        o.remove("accountId");
        o.remove("cardNumber");
        o.put("next", OrderService.NEXT.getOrDefault((String) o.get("status"), List.of()));
        return o;
    }

    @Transactional
    public void changeStatus(long id, String status, String reason, long merchantUserId) {
        orders.changeStatus(id, status, reason, merchantUserId, false);
    }

    public List<Map<String, Object>> messages(long id, long placeId) {
        get(id, placeId);
        db.update("UPDATE order_message SET read_at = now() WHERE order_id = :id AND sender = 'CLIENT' AND read_at IS NULL", Db.p("id", id));
        return Messages.list(db, id);
    }

    public Map<String, Object> send(long id, long placeId, long merchantUserId, String body) {
        Map<String, Object> o = get(id, placeId);
        Map<String, Object> m = Messages.post(db, id, "COMMERCE", merchantUserId, body);
        Long account = db.value("SELECT account_id FROM app_order WHERE id = :id", Db.p("id", id), Long.class);
        notifications.send(account, "MESSAGE", "Message de " + o.get("placeName"), body.length() > 120 ? body.substring(0, 120) + "…" : body,
                "orders/" + id + "/messages");
        return m;
    }
}
