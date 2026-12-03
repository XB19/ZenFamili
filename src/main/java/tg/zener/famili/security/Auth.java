package tg.zener.famili.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import tg.zener.famili.common.ApiException;

/** Personne connectée pour la requête en cours. */
public final class Auth {

    private Auth() {}

    public static Principal current() {
        Authentication a = SecurityContextHolder.getContext().getAuthentication();
        if (a == null || !(a.getPrincipal() instanceof Principal p)) {
            throw new ApiException(org.springframework.http.HttpStatus.UNAUTHORIZED, "NON_CONNECTE", "Connexion requise");
        }
        return p;
    }

    /** Client connecté (refusé à un commerçant). */
    public static Principal client() {
        Principal p = current();
        if (!p.client()) {
            throw ApiException.forbidden("Réservé aux clients");
        }
        return p;
    }

    /** Commerçant connecté (employé ou caisse). */
    public static Principal merchant() {
        Principal p = current();
        if (!p.merchant()) {
            throw ApiException.forbidden("Réservé aux commerçants");
        }
        return p;
    }

    public static long accountId() {
        return client().id();
    }
}
