package tg.zener.famili.accounts;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.security.Auth;
import tg.zener.famili.security.JwtService;
import tg.zener.famili.security.Principal;

/**
 * Comptes clients : inscription avec vérification du numéro par SMS, connexion (téléphone + mot de passe), mot de passe
 * oublié, profil, suppression du compte. La ZenCard n'est pas nécessaire pour avoir un compte.
 */
@RestController
public class AccountController {

    static final String ACCOUNT = """
            \sSELECT a.id, a.first_name, a.last_name, a.phone, a.email, a.created_at,
                   (SELECT count(*) FROM linked_card c WHERE c.account_id = a.id) AS cards
            FROM account a""";

    private final Db db;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final OtpService otp;

    public AccountController(Db db, PasswordEncoder encoder, JwtService jwt, OtpService otp) {
        this.db = db;
        this.encoder = encoder;
        this.jwt = jwt;
        this.otp = otp;
    }

    private Map<String, Object> account(long id) {
        Map<String, Object> a = db.require(ACCOUNT + " WHERE a.id = :id", Db.p("id", id), "Compte introuvable");
        a.put("hasCard", ((Number) a.get("cards")).longValue() > 0);
        return a;
    }

    private Map<String, Object> session(long id) {
        db.update("UPDATE account SET last_login_at = now() WHERE id = :id", Db.p("id", id));
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("token", jwt.issue(Principal.Kind.CLIENT, id));
        r.put("account", account(id));
        return r;
    }

    private static Map<String, Object> sent(String phone, String code) {
        Map<String, Object> r = new LinkedHashMap<>();
        r.put("phone", phone);
        r.put("codeSent", true);
        if (code != null) {
            r.put("devCode", code); // OTP_EXPOSE=true seulement
        }
        return r;
    }

    public record Register(@NotBlank String firstName, @NotBlank String lastName, @NotBlank String phone, @Email String email,
                           @NotBlank @Size(min = 8, message = "8 caractères minimum") String password) {}

    /** Inscription : compte créé non vérifié, code envoyé par SMS. Un numéro inscrit mais jamais vérifié peut recommencer. */
    @PostMapping("/api/auth/register")
    @Transactional
    public Map<String, Object> register(@Valid @RequestBody Register f) {
        String phone = OtpService.phone(f.phone());
        String email = f.email() == null || f.email().isBlank() ? null : f.email().trim().toLowerCase();
        Map<String, Object> existing = db.one("SELECT id, phone_verified_at FROM account WHERE phone = :p AND deleted_at IS NULL",
                Db.p("p", phone));
        if (existing != null && existing.get("phoneVerifiedAt") != null) {
            throw ApiException.conflict("Ce numéro a déjà un compte : connectez-vous");
        }
        if (email != null && db.count("SELECT count(*) FROM account WHERE email = :e AND phone <> :p", Db.p("e", email, "p", phone)) > 0) {
            throw ApiException.conflict("Cet email est déjà utilisé");
        }
        Map<String, Object> p = Db.p("fn", f.firstName().trim(), "ln", f.lastName().trim(), "p", phone, "e", email,
                "h", encoder.encode(f.password()));
        if (existing == null) {
            db.update("""
                    \sINSERT INTO account (first_name, last_name, phone, email, password_hash) VALUES (:fn, :ln, :p, :e, :h)""", p);
        } else {
            db.update("""
                    \sUPDATE account SET first_name = :fn, last_name = :ln, email = :e, password_hash = :h WHERE phone = :p""", p);
        }
        return sent(phone, otp.send(phone, "INSCRIPTION"));
    }

    public record Verify(@NotBlank String phone, @NotBlank String code) {}

    /** Code reçu par SMS : numéro vérifié, connexion ouverte. */
    @PostMapping("/api/auth/verify")
    @Transactional
    public Map<String, Object> verify(@Valid @RequestBody Verify f) {
        String phone = OtpService.phone(f.phone());
        Long id = db.value("SELECT id FROM account WHERE phone = :p AND deleted_at IS NULL", Db.p("p", phone), Long.class);
        if (id == null) {
            throw ApiException.notFound("Aucun compte pour ce numéro");
        }
        otp.check(phone, "INSCRIPTION", f.code());
        db.update("UPDATE account SET phone_verified_at = COALESCE(phone_verified_at, now()) WHERE id = :id", Db.p("id", id));
        return session(id);
    }

    public record Resend(@NotBlank String phone) {}

    @PostMapping("/api/auth/resend")
    public Map<String, Object> resend(@Valid @RequestBody Resend f) {
        String phone = OtpService.phone(f.phone());
        if (db.count("SELECT count(*) FROM account WHERE phone = :p AND deleted_at IS NULL AND phone_verified_at IS NULL",
                Db.p("p", phone)) == 0) {
            throw ApiException.notFound("Aucune inscription en attente pour ce numéro");
        }
        return sent(phone, otp.send(phone, "INSCRIPTION"));
    }

    public record Login(@NotBlank String phone, @NotBlank String password) {}

    @PostMapping("/api/auth/login")
    public Map<String, Object> login(@Valid @RequestBody Login f) {
        String phone = OtpService.phone(f.phone());
        Map<String, Object> a = db.one("SELECT id, password_hash, phone_verified_at FROM account WHERE phone = :p AND deleted_at IS NULL",
                Db.p("p", phone));
        if (a == null || !encoder.matches(f.password(), (String) a.get("passwordHash"))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "IDENTIFIANTS", "Numéro ou mot de passe incorrect");
        }
        if (a.get("phoneVerifiedAt") == null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "NUMERO_NON_VERIFIE", "Numéro pas encore vérifié : saisissez le code reçu par SMS");
        }
        return session(((Number) a.get("id")).longValue());
    }

    public record Forgot(@NotBlank String phone) {}

    /** Mot de passe oublié, étape 1 : code par SMS (même réponse si le numéro n'a pas de compte). */
    @PostMapping("/api/auth/password/forgot")
    public Map<String, Object> forgot(@Valid @RequestBody Forgot f) {
        String phone = OtpService.phone(f.phone());
        boolean known = db.count("SELECT count(*) FROM account WHERE phone = :p AND deleted_at IS NULL AND phone_verified_at IS NOT NULL",
                Db.p("p", phone)) > 0;
        return sent(phone, known ? otp.send(phone, "MOT_DE_PASSE") : null);
    }

    public record Reset(@NotBlank String phone, @NotBlank String code,
                        @NotBlank @Size(min = 8, message = "8 caractères minimum") String password) {}

    @PostMapping("/api/auth/password/reset")
    @Transactional
    public Map<String, Object> reset(@Valid @RequestBody Reset f) {
        String phone = OtpService.phone(f.phone());
        otp.check(phone, "MOT_DE_PASSE", f.code());
        int n = db.update("UPDATE account SET password_hash = :h WHERE phone = :p AND deleted_at IS NULL",
                Db.p("p", phone, "h", encoder.encode(f.password())));
        if (n == 0) {
            throw ApiException.notFound("Aucun compte pour ce numéro");
        }
        return Map.of("ok", true, "message", "Mot de passe modifié : vous pouvez vous connecter");
    }

    // ------------------------------------------------------------------ profil

    @GetMapping("/api/me")
    public Map<String, Object> me() {
        return account(Auth.accountId());
    }

    public record Profile(@NotBlank String firstName, @NotBlank String lastName, @Email String email) {}

    @PutMapping("/api/me")
    public Map<String, Object> update(@Valid @RequestBody Profile f) {
        long id = Auth.accountId();
        String email = f.email() == null || f.email().isBlank() ? null : f.email().trim().toLowerCase();
        if (email != null && db.count("SELECT count(*) FROM account WHERE email = :e AND id <> :id", Db.p("e", email, "id", id)) > 0) {
            throw ApiException.conflict("Cet email est déjà utilisé");
        }
        db.update("UPDATE account SET first_name = :fn, last_name = :ln, email = :e WHERE id = :id",
                Db.p("id", id, "fn", f.firstName().trim(), "ln", f.lastName().trim(), "e", email));
        return account(id);
    }

    public record Password(@NotBlank String current, @NotBlank @Size(min = 8, message = "8 caractères minimum") String password) {}

    @PostMapping("/api/me/password")
    public Map<String, Object> password(@Valid @RequestBody Password f) {
        long id = Auth.accountId();
        String hash = db.value("SELECT password_hash FROM account WHERE id = :id", Db.p("id", id), String.class);
        if (!encoder.matches(f.current(), hash)) {
            throw new ApiException("MOT_DE_PASSE_INCORRECT", "Mot de passe actuel incorrect");
        }
        db.update("UPDATE account SET password_hash = :h WHERE id = :id", Db.p("id", id, "h", encoder.encode(f.password())));
        return Map.of("ok", true);
    }

    public record Delete(@NotBlank String password) {}

    /**
     * Suppression du compte (exigée par l'App Store et le Play Store) : données personnelles effacées, cartes et adresses
     * déliées ; les commandes restent (comptabilité) sans nom ni téléphone. Les ZenCards elles-mêmes ne sont pas touchées.
     */
    @DeleteMapping("/api/me")
    @Transactional
    public Map<String, Object> delete(@Valid @RequestBody Delete f) {
        long id = Auth.accountId();
        String hash = db.value("SELECT password_hash FROM account WHERE id = :id", Db.p("id", id), String.class);
        if (!encoder.matches(f.password(), hash)) {
            throw new ApiException("MOT_DE_PASSE_INCORRECT", "Mot de passe incorrect");
        }
        db.update("DELETE FROM linked_card WHERE account_id = :id", Db.p("id", id));
        db.update("DELETE FROM address WHERE account_id = :id", Db.p("id", id));
        db.update("""
                \sUPDATE account SET first_name = 'Compte', last_name = 'supprimé', phone = 'supprime-' || id, email = NULL,
                       password_hash = '-', deleted_at = now() WHERE id = :id""", Db.p("id", id));
        db.update("UPDATE app_order SET delivery_phone = NULL, landmark = NULL WHERE account_id = :id", Db.p("id", id));
        return Map.of("ok", true);
    }
}
