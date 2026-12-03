package tg.zener.famili.orders;

import java.util.List;
import java.util.Map;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;

/** Messages d'une commande entre le client et la personne en charge au restaurant ou à la boutique. */
final class Messages {

    private Messages() {}

    static List<Map<String, Object>> list(Db db, long orderId) {
        return db.list("""
                \sSELECT m.id, m.sender, m.body, m.created_at, m.read_at, u.name AS merchant_name
                FROM order_message m LEFT JOIN merchant_user u ON u.id = m.merchant_user_id
                WHERE m.order_id = :o ORDER BY m.created_at, m.id""", Db.p("o", orderId));
    }

    static Map<String, Object> post(Db db, long orderId, String sender, Long merchantUserId, String body) {
        String text = body == null ? "" : body.trim();
        if (text.isEmpty() || text.length() > 1000) {
            throw new ApiException("Message vide ou trop long (1 000 caractères au plus)");
        }
        long id = db.insert("""
                \sINSERT INTO order_message (order_id, sender, merchant_user_id, body) VALUES (:o, :s, :m, :b)""",
                Db.p("o", orderId, "s", sender, "m", merchantUserId, "b", text));
        return db.one("SELECT id, sender, body, created_at FROM order_message WHERE id = :id", Db.p("id", id));
    }
}
