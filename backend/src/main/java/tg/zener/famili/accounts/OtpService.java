package tg.zener.famili.accounts;

import java.security.SecureRandom;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.common.Settings;

/**
 * Codes de vérification à 6 chiffres envoyés par SMS (inscription, mot de passe oublié, changement de numéro).
 * Les SMS vont dans sms_outbox (simulés tant qu'aucun fournisseur n'est branché). 5 essais par code, 1 envoi par minute.
 */
@Service
public class OtpService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final Db db;
    private final PasswordEncoder encoder;
    private final Settings settings;
    private final boolean expose;

    public OtpService(Db db, PasswordEncoder encoder, Settings settings, @Value("${app.otp.expose}") boolean expose) {
        this.db = db;
        this.encoder = encoder;
        this.settings = settings;
        this.expose = expose;
    }

    /** Envoie un code ; renvoie le code seulement si OTP_EXPOSE=true (tests). */
    public String send(String phone, String purpose) {
        if (db.count("""
                \sSELECT count(*) FROM otp_code WHERE phone = :p AND purpose = :pu AND created_at > now() - interval '60 seconds'""",
                Db.p("p", phone, "pu", purpose)) > 0) {
            throw new ApiException(org.springframework.http.HttpStatus.TOO_MANY_REQUESTS, "TROP_TOT",
                    "Un code vient d'être envoyé : attendez une minute avant d'en demander un autre");
        }
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        db.update("""
                \sINSERT INTO otp_code (phone, purpose, code_hash, expires_at)
                VALUES (:p, :pu, :h, now() + make_interval(mins => CAST(:m AS int)))""",
                Db.p("p", phone, "pu", purpose, "h", encoder.encode(code), "m", settings.getLong("otp.ttl_minutes", 10)));
        db.update("INSERT INTO sms_outbox (phone, body) VALUES (:p, :b)",
                Db.p("p", phone, "b", "ZenFamili : votre code est " + code + ". Il expire dans " + settings.getLong("otp.ttl_minutes", 10)
                        + " minutes. Ne le communiquez à personne."));
        return expose ? code : null;
    }

    /** Vérifie le dernier code non utilisé ; le consomme s'il est bon. */
    public void check(String phone, String purpose, String code) {
        Map<String, Object> o = db.one("""
                \sSELECT id, code_hash, attempts, expires_at < now() AS expired FROM otp_code
                WHERE phone = :p AND purpose = :pu AND used_at IS NULL ORDER BY created_at DESC LIMIT 1""",
                Db.p("p", phone, "pu", purpose));
        if (o == null || Boolean.TRUE.equals(o.get("expired"))) {
            throw new ApiException("CODE_EXPIRE", "Code expiré : demandez un nouveau code");
        }
        if (((Number) o.get("attempts")).intValue() >= 5) {
            throw new ApiException("CODE_BLOQUE", "Trop d'essais : demandez un nouveau code");
        }
        if (code == null || !encoder.matches(code.trim(), (String) o.get("codeHash"))) {
            db.update("UPDATE otp_code SET attempts = attempts + 1 WHERE id = :id", Db.p("id", o.get("id")));
            throw new ApiException("CODE_INCORRECT", "Code incorrect");
        }
        db.update("UPDATE otp_code SET used_at = now() WHERE id = :id", Db.p("id", o.get("id")));
    }

    /** +228 par défaut ; espaces retirés (« 90 00 00 01 » → « +22890000001 »). */
    public static String phone(String raw) {
        if (raw == null) {
            throw new ApiException("Numéro de téléphone requis");
        }
        String d = raw.replaceAll("[^0-9+]", "");
        if (d.startsWith("00")) {
            d = "+" + d.substring(2);
        }
        if (!d.startsWith("+")) {
            d = "+228" + d;
        }
        if (!d.matches("\\+(228|229|226)\\d{8}")) {
            throw new ApiException("Numéro de téléphone invalide (Togo, Bénin ou Burkina, 8 chiffres)");
        }
        return d;
    }
}
