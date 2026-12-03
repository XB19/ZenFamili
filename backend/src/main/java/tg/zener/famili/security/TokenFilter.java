package tg.zener.famili.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tg.zener.famili.common.Db;

/**
 * « Authorization: Bearer … » : client ou employé d'un commerce. Une caisse (demandes de paiement par QR) s'authentifie
 * par « X-Terminal-Code » (code du lieu) + « X-Terminal-Key ».
 */
@Component
public class TokenFilter extends OncePerRequestFilter {

    private final JwtService jwt;
    private final Db db;

    public TokenFilter(JwtService jwt, Db db) {
        this.jwt = jwt;
        this.db = db;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        String header = req.getHeader("Authorization");
        Principal p = null;
        if (header != null && header.startsWith("Bearer ")) {
            JwtService.Subject s = jwt.read(header.substring(7).trim());
            if (s != null && s.kind() == Principal.Kind.CLIENT) {
                Map<String, Object> a = db.one("""
                        \sSELECT id, first_name || ' ' || last_name AS name FROM account
                        WHERE id = :id AND deleted_at IS NULL AND phone_verified_at IS NOT NULL""", Db.p("id", s.id()));
                p = a == null ? null : new Principal(Principal.Kind.CLIENT, s.id(), (String) a.get("name"), null);
            } else if (s != null) {
                Map<String, Object> m = db.one("""
                        \sSELECT u.id, u.name, u.place_id FROM merchant_user u JOIN place pl ON pl.id = u.place_id
                        WHERE u.id = :id AND u.active AND pl.active""", Db.p("id", s.id()));
                p = m == null ? null : new Principal(Principal.Kind.COMMERCE, s.id(), (String) m.get("name"), ((Number) m.get("placeId")).longValue());
            }
        } else if (req.getHeader("X-Terminal-Key") != null && req.getHeader("X-Terminal-Code") != null) {
            Map<String, Object> pl = db.one("""
                    \sSELECT id, name FROM place WHERE code = :c AND active AND terminal_key_hash = :h""",
                    Db.p("c", req.getHeader("X-Terminal-Code"), "h", JwtService.sha256(req.getHeader("X-Terminal-Key"))));
            p = pl == null ? null : new Principal(Principal.Kind.COMMERCE, 0, "Caisse · " + pl.get("name"), ((Number) pl.get("id")).longValue());
        }
        if (p != null) {
            SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(p, null,
                    List.of(new SimpleGrantedAuthority(p.client() ? "CLIENT" : "COMMERCE"))));
        }
        chain.doFilter(req, res);
    }
}
