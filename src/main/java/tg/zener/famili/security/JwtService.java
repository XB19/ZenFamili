package tg.zener.famili.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Jetons JWT HS256 : sub = « C:<id compte> » (client) ou « M:<id employé> » (commerçant). */
@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64D = Base64.getUrlDecoder();

    private final byte[] secret;
    private final Duration ttl;
    private final ObjectMapper json;

    public JwtService(@Value("${app.jwt.secret}") String secret, @Value("${app.jwt.ttl-days}") long ttlDays, ObjectMapper json) {
        if (secret.length() < 32) {
            throw new IllegalStateException("JWT_SECRET doit contenir au moins 32 caractères");
        }
        if (secret.startsWith("dev-")) {
            log.warn("JWT_SECRET de développement utilisé : à remplacer en production");
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.ttl = Duration.ofDays(ttlDays);
        this.json = json;
    }

    public record Subject(Principal.Kind kind, long id) {}

    public String issue(Principal.Kind kind, long id) {
        Instant now = Instant.now();
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", (kind == Principal.Kind.CLIENT ? "C:" : "M:") + id);
        claims.put("iat", now.getEpochSecond());
        claims.put("exp", now.plus(ttl).getEpochSecond());
        try {
            String header = B64.encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));
            String payload = B64.encodeToString(json.writeValueAsBytes(claims));
            return header + "." + payload + "." + sign(header + "." + payload);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** Sujet d'un jeton valide et non expiré, sinon null. */
    public Subject read(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                return null;
            }
            byte[] expected = sign(parts[0] + "." + parts[1]).getBytes(StandardCharsets.US_ASCII);
            if (!MessageDigest.isEqual(expected, parts[2].getBytes(StandardCharsets.US_ASCII))) {
                return null;
            }
            JsonNode claims = json.readTree(B64D.decode(parts[1]));
            if (claims.path("exp").asLong() < Instant.now().getEpochSecond()) {
                return null;
            }
            String sub = claims.path("sub").asText();
            Principal.Kind kind = sub.startsWith("C:") ? Principal.Kind.CLIENT : sub.startsWith("M:") ? Principal.Kind.COMMERCE : null;
            return kind == null ? null : new Subject(kind, Long.parseLong(sub.substring(2)));
        } catch (Exception e) {
            return null;
        }
    }

    private String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret, "HmacSHA256"));
        return B64.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.US_ASCII)));
    }

    public static String sha256(String value) {
        try {
            return java.util.HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
