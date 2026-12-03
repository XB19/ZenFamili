package tg.zener.famili.zener;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import tg.zener.famili.common.ApiException;

/**
 * ZENER Station Manager (central), où restent les ZenCards : API partenaire /api/partner, clé X-Partner-Key.
 * Les refus de la carte (PIN incorrect, solde insuffisant, plafond…) remontent tels quels (422, code et message).
 * Station Manager injoignable : 503 « ZENER_INDISPONIBLE ».
 */
@Component
public class ZenerClient {

    private static final TypeReference<Map<String, Object>> MAP = new TypeReference<>() {};
    private static final TypeReference<List<Map<String, Object>>> LIST = new TypeReference<>() {};

    private final String url;
    private final String key;
    private final ObjectMapper json;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    public ZenerClient(@Value("${app.zener.url}") String url, @Value("${app.zener.partner-key}") String key, ObjectMapper json) {
        this.url = url.replaceAll("/+$", "");
        this.key = key;
        this.json = json;
    }

    public List<Map<String, Object>> cardTypes() {
        return json.convertValue(send("GET", "/api/partner/card-types", null), LIST);
    }

    /** Carte + PIN corrects : résumé de la carte (liaison à un compte). */
    public Map<String, Object> verify(String number, String pin) {
        return map(send("POST", "/api/partner/cards/verify", Map.of("number", number, "pin", pin)));
    }

    public Map<String, Object> card(String number) {
        return map(send("GET", "/api/partner/cards/" + digits(number), null));
    }

    public List<Map<String, Object>> movements(String number, int limit) {
        return json.convertValue(send("GET", "/api/partner/cards/" + digits(number) + "/movements?limit=" + limit, null), LIST);
    }

    /** Débit de la carte (idempotent par uuid). */
    public Map<String, Object> charge(String number, UUID uuid, long amount, String pin, String description) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("uuid", uuid);
        body.put("amount", amount);
        body.put("pin", pin);
        body.put("description", description);
        return map(send("POST", "/api/partner/cards/" + digits(number) + "/charge", body));
    }

    public Map<String, Object> refund(String number, UUID uuid, UUID original, String reason) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("uuid", uuid);
        body.put("original", original);
        body.put("reason", reason);
        return map(send("POST", "/api/partner/cards/" + digits(number) + "/refund", body));
    }

    /** Recharge payée en mobile money (idempotente par la référence du paiement). */
    public Map<String, Object> credit(String number, long amount, String paymentRef) {
        return map(send("POST", "/api/partner/cards/" + digits(number) + "/credit", Map.of("amount", amount, "paymentRef", paymentRef)));
    }

    /** Carte commandée remise au point de retrait. */
    public Map<String, Object> issue(String cardNumber, String typeCode, Map<String, Object> holder, long deposit, String paymentRef) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("cardNumber", cardNumber);
        body.put("typeCode", typeCode);
        body.put("holder", holder);
        body.put("deposit", deposit);
        body.put("paymentRef", paymentRef);
        return map(send("POST", "/api/partner/cards/issue", body));
    }

    public Map<String, Object> setPin(String number, String pin, String currentPin) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("pin", pin);
        body.put("currentPin", currentPin);
        return map(send("POST", "/api/partner/cards/" + digits(number) + "/pin", body));
    }

    public static String digits(String number) {
        return number == null ? "" : number.replaceAll("[^0-9]", "");
    }

    private Map<String, Object> map(JsonNode n) {
        return json.convertValue(n, MAP);
    }

    private JsonNode send(String method, String path, Object body) {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(url + path)).timeout(Duration.ofSeconds(20))
                .header("X-Partner-Key", key).header("Accept", "application/json");
        try {
            if (body == null) {
                b.method(method, HttpRequest.BodyPublishers.noBody());
            } else {
                b.header("Content-Type", "application/json").method(method, HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
            }
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
        HttpResponse<String> res;
        try {
            res = http.send(b.build(), HttpResponse.BodyHandlers.ofString());
        } catch (java.io.IOException e) {
            throw unavailable();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw unavailable();
        }
        JsonNode n;
        try {
            n = res.body() == null || res.body().isBlank() ? json.nullNode() : json.readTree(res.body());
        } catch (Exception e) {
            n = json.nullNode();
        }
        if (res.statusCode() >= 400) {
            if (res.statusCode() == 401 || res.statusCode() == 404 && "PARTENAIRE".equals(n.path("code").asText())) {
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "ZENER_INDISPONIBLE",
                        "Service des cartes indisponible (configuration du partenaire)");
            }
            HttpStatus st = HttpStatus.resolve(res.statusCode());
            throw new ApiException(st == null ? HttpStatus.BAD_GATEWAY : st, n.path("code").asText("ZENER"),
                    n.path("message").asText("Erreur du service des cartes"));
        }
        return n;
    }

    private static ApiException unavailable() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "ZENER_INDISPONIBLE",
                "Service des cartes momentanément indisponible, réessayez dans un instant");
    }
}
