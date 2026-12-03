package tg.zener.famili.common;

import org.springframework.stereotype.Component;

/** Paramètres modifiables (table setting). */
@Component
public class Settings {

    private final Db db;

    public Settings(Db db) {
        this.db = db;
    }

    public String get(String key, String fallback) {
        String v = db.value("SELECT value FROM setting WHERE key = :k", Db.p("k", key), String.class);
        return v == null ? fallback : v;
    }

    public long getLong(String key, long fallback) {
        try {
            return Long.parseLong(get(key, String.valueOf(fallback)).trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
