package tg.zener.famili.orders;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Map;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.Db;
import tg.zener.famili.security.Auth;

/** Mes adresses (livraison Bonici / Daba) : position sur la carte, quartier, repère en clair, téléphone. */
@RestController
public class AddressController {

    private static final String SELECT = """
            \sSELECT id, label, district, landmark, latitude, longitude, phone, is_default, created_at FROM address""";

    private final Db db;

    public AddressController(Db db) {
        this.db = db;
    }

    @GetMapping("/api/addresses")
    public List<Map<String, Object>> list() {
        return db.list(SELECT + " WHERE account_id = :a ORDER BY is_default DESC, created_at", Db.p("a", Auth.accountId()));
    }

    public record AddressForm(@NotBlank String label, String district, String landmark, @NotNull Double latitude, @NotNull Double longitude,
                              String phone, Boolean isDefault) {}

    @PostMapping("/api/addresses")
    @Transactional
    public Map<String, Object> create(@Valid @RequestBody AddressForm f) {
        long a = Auth.accountId();
        boolean first = db.count("SELECT count(*) FROM address WHERE account_id = :a", Db.p("a", a)) == 0;
        boolean def = first || Boolean.TRUE.equals(f.isDefault());
        if (def) {
            db.update("UPDATE address SET is_default = false WHERE account_id = :a", Db.p("a", a));
        }
        long id = db.insert("""
                \sINSERT INTO address (account_id, label, district, landmark, latitude, longitude, phone, is_default)
                VALUES (:a, :l, :d, :lm, :lat, :lng, :p, :def)""",
                Db.p("a", a, "l", f.label().trim(), "d", f.district(), "lm", f.landmark(), "lat", f.latitude(), "lng", f.longitude(),
                        "p", f.phone(), "def", def));
        return db.one(SELECT + " WHERE id = :id", Db.p("id", id));
    }

    @PutMapping("/api/addresses/{id}")
    @Transactional
    public Map<String, Object> update(@PathVariable long id, @Valid @RequestBody AddressForm f) {
        long a = Auth.accountId();
        db.require(SELECT + " WHERE id = :id AND account_id = :a", Db.p("id", id, "a", a), "Adresse introuvable");
        if (Boolean.TRUE.equals(f.isDefault())) {
            db.update("UPDATE address SET is_default = false WHERE account_id = :a", Db.p("a", a));
        }
        db.update("""
                \sUPDATE address SET label = :l, district = :d, landmark = :lm, latitude = :lat, longitude = :lng, phone = :p,
                       is_default = is_default OR :def WHERE id = :id""",
                Db.p("id", id, "l", f.label().trim(), "d", f.district(), "lm", f.landmark(), "lat", f.latitude(), "lng", f.longitude(),
                        "p", f.phone(), "def", Boolean.TRUE.equals(f.isDefault())));
        return db.one(SELECT + " WHERE id = :id", Db.p("id", id));
    }

    @DeleteMapping("/api/addresses/{id}")
    public Map<String, Object> delete(@PathVariable long id) {
        int n = db.update("DELETE FROM address WHERE id = :id AND account_id = :a", Db.p("id", id, "a", Auth.accountId()));
        return Map.of("deleted", n);
    }
}
