package tg.zener.famili.security;

/**
 * Personne connectée : un client (compte ZenFamili) ou un commerçant (employé d'un restaurant Bonici, d'une boutique
 * Daba, d'une Oasis ou d'un point de vente). Une caisse authentifiée par sa clé est un commerçant sans employé (id 0).
 */
public record Principal(Kind kind, long id, String name, Long placeId) {

    public enum Kind { CLIENT, COMMERCE }

    public boolean client() {
        return kind == Kind.CLIENT;
    }

    public boolean merchant() {
        return kind == Kind.COMMERCE;
    }

    /** Employé du commerce (null pour une caisse authentifiée par sa clé). */
    public Long merchantUserId() {
        return merchant() && id > 0 ? id : null;
    }
}
