package tg.zener.famili.demo;

import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.Db;
import tg.zener.famili.security.JwtService;

/**
 * Données de démonstration (DEMO_DATA=true, base sans compte) : un client avec la carte Club de démonstration du
 * Station Manager (601128474410, PIN 1234), une adresse, des comptes commerçants et les clés des caisses.
 * Mot de passe de tous les comptes : « zenfamili ». À retirer avant la mise en service.
 */
@Component
@RestController
public class DemoSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoSeeder.class);

    private final Db db;
    private final PasswordEncoder encoder;
    private final boolean enabled;

    public DemoSeeder(Db db, PasswordEncoder encoder, @Value("${app.demo-data}") boolean enabled) {
        this.db = db;
        this.encoder = encoder;
        this.enabled = enabled;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled || db.count("SELECT count(*) FROM account", Map.of()) > 0) {
            return;
        }
        String pw = encoder.encode("zenfamili");
        long client = db.insert("""
                \sINSERT INTO account (first_name, last_name, phone, email, password_hash, phone_verified_at)
                VALUES ('Komi', 'Mensah', '+22890000001', 'client.demo@zenfamili.tg', :h, now())""", Db.p("h", pw));
        db.update("INSERT INTO linked_card (account_id, card_number, label) VALUES (:a, '601128474410', 'Carte Club')", Db.p("a", client));
        db.update("""
                \sINSERT INTO address (account_id, label, district, landmark, latitude, longitude, phone, is_default)
                VALUES (:a, 'Maison', 'Agoè Assiyéyé', 'Derrière la pharmacie du carrefour', 6.236500, 1.216900, '+22890000001', true)""",
                Db.p("a", client));
        // sans carte : pour essayer la commande de ZenCard
        db.update("""
                \sINSERT INTO account (first_name, last_name, phone, password_hash, phone_verified_at)
                VALUES ('Ama', 'Sans Carte', '+22890000002', :h, now())""", Db.p("h", pw));
        Object[][] staff = {
                {"BONICI-AGOE-2-LIONS", "Responsable Bonici Agoè", "bonici.agoe@zenfamili.tg"},
                {"DABA-AGOE", "Responsable Daba Agoè", "daba.agoe@zenfamili.tg"},
                {"OASIS-AGOE-2-LIONS", "Accueil Oasis Agoè", "oasis.agoe@zenfamili.tg"},
                {"PDV-ZENER-SIEGE", "Accueil du siège", "siege@zenfamili.tg"}};
        for (Object[] s : staff) {
            db.update("""
                    \sINSERT INTO merchant_user (place_id, name, email, password_hash)
                    SELECT id, :n, :e, :h FROM place WHERE code = :c""", Db.p("c", s[0], "n", s[1], "e", s[2], "h", pw));
        }
        // clé de chaque caisse : « demo- » + code du lieu en minuscules
        for (Map<String, Object> p : db.list("SELECT id, code FROM place")) {
            db.update("UPDATE place SET terminal_key_hash = :h WHERE id = :id",
                    Db.p("id", p.get("id"), "h", JwtService.sha256("demo-" + ((String) p.get("code")).toLowerCase())));
        }
        log.info("Démonstration ZenFamili : client +22890000001 / zenfamili (carte Club 601128474410, PIN 1234), "
                + "client sans carte +22890000002, commerçants bonici.agoe@zenfamili.tg… / zenfamili");
    }

    @GetMapping("/api/health")
    public Map<String, Object> health() {
        return Map.of("status", "UP");
    }
}
