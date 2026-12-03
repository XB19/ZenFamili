package tg.zener.famili.common;

import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.security.Auth;

/**
 * Notifications du client (cloche de l'application) : changement d'état d'une commande, message du restaurant, carte
 * prête au retrait, paiements. link = écran à ouvrir (« orders/12 », « card-orders/3 », « cards/5 »). L'envoi sur le
 * téléphone (push) se branchera ici.
 */
@RestController
public class Notifications {

    private final Db db;

    public Notifications(Db db) {
        this.db = db;
    }

    public void send(long accountId, String kind, String title, String body, String link) {
        db.update("""
                \sINSERT INTO notification (account_id, kind, title, body, link) VALUES (:a, :k, :t, :b, :l)""",
                Db.p("a", accountId, "k", kind, "t", title, "b", body, "l", link));
    }

    @GetMapping("/api/notifications")
    public Map<String, Object> list(@RequestParam(required = false) Integer page, @RequestParam(required = false) Integer size) {
        long a = Auth.accountId();
        int sz = Page.size(size);
        int pg = Page.page(page);
        List<Map<String, Object>> items = db.list("""
                \sSELECT id, kind, title, body, link, read_at, created_at FROM notification WHERE account_id = :a
                ORDER BY created_at DESC LIMIT :l OFFSET :o""", Db.p("a", a, "l", sz, "o", pg * sz));
        return Map.of("items", items, "unread", db.count("SELECT count(*) FROM notification WHERE account_id = :a AND read_at IS NULL",
                Db.p("a", a)), "page", pg, "size", sz);
    }

    @PostMapping("/api/notifications/{id}/read")
    public Map<String, Object> read(@PathVariable long id) {
        db.update("UPDATE notification SET read_at = COALESCE(read_at, now()) WHERE id = :id AND account_id = :a",
                Db.p("id", id, "a", Auth.accountId()));
        return Map.of("ok", true);
    }

    @PostMapping("/api/notifications/read-all")
    public Map<String, Object> readAll() {
        int n = db.update("UPDATE notification SET read_at = now() WHERE account_id = :a AND read_at IS NULL", Db.p("a", Auth.accountId()));
        return Map.of("read", n);
    }
}
