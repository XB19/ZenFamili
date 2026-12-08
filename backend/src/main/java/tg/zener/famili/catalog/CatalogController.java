package tg.zener.famili.catalog;

import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.common.Db;
import tg.zener.famili.security.Auth;

/**
 * Catalogue (Nos produits) et lieux (onglet Stations), consultables sans connexion.
 * Une catégorie a un parcours : ACHAT (acheter, payé par carte), REPAS (panier Bonici / Daba, livraison ou retrait)
 * ou CARTE (commande de ZenCard). Certaines catégories ont des sous-catégories (marques, menu Bonici).
 * Un produit peut avoir des variantes (tailles, parfums) : produits enfants à leur prix, renvoyés dans variants ; c'est
 * la variante qui se commande. place_codes : lieux qui servent le produit (NULL = tous).
 */
@RestController
public class CatalogController {

    private static final String CATEGORY = """
            \sSELECT c.id, c.code, c.name, c.subtitle, c.image, c.flow, c.place_kind, c.sort,
                   (SELECT count(*) FROM category s WHERE s.parent_id = c.id AND s.active) AS children,
                   (SELECT count(*) FROM product p WHERE p.category_id = c.id AND p.active AND p.parent_id IS NULL) AS products
            FROM category c""";

    private static final String PRODUCT = """
            \sSELECT p.id, p.name, p.subtitle, p.description, p.price, p.unit, p.images, p.variable_price, p.parent_id, p.variant,
                   p.place_codes, c.code AS category_code, c.name AS category_name, c.flow, c.place_kind,
                   (SELECT coalesce(json_agg(json_build_object('id', v.id, 'label', v.variant, 'price', v.price) ORDER BY v.sort, v.id), '[]')
                    FROM product v WHERE v.parent_id = p.id AND v.active) AS variants
            FROM product p JOIN category c ON c.id = p.category_id""";

    private final Db db;

    public CatalogController(Db db) {
        this.db = db;
    }

    /** Catégories de premier niveau (grille Nos produits). */
    @GetMapping("/api/catalog/categories")
    public List<Map<String, Object>> categories() {
        return db.list(CATEGORY + " WHERE c.parent_id IS NULL AND c.active ORDER BY c.sort");
    }

    /** Une catégorie : ses sous-catégories s'il y en a, sinon ses produits (recherche q facultative). */
    @GetMapping("/api/catalog/categories/{code}")
    public Map<String, Object> category(@PathVariable String code, @RequestParam(required = false) String q) {
        Map<String, Object> c = db.require(CATEGORY + " WHERE c.code = :c AND c.active", Db.p("c", code), "Catégorie introuvable");
        c.put("parent", db.one("""
                \sSELECT p.code, p.name FROM category p JOIN category c ON c.parent_id = p.id WHERE c.code = :c""", Db.p("c", code)));
        c.put("subcategories", db.list(CATEGORY + " WHERE c.parent_id = :id AND c.active ORDER BY c.sort", Db.p("id", c.get("id"))));
        c.put("items", db.list(PRODUCT + """
                 \sWHERE c.code = :c AND p.active AND p.parent_id IS NULL
                   AND (CAST(:q AS text) IS NULL OR p.name ILIKE '%' || :q || '%' OR p.subtitle ILIKE '%' || :q || '%')
                ORDER BY p.sort, p.name""", Db.p("c", code, "q", q == null || q.isBlank() ? null : q.trim())));
        return c;
    }

    @GetMapping("/api/catalog/products/{id}")
    public Map<String, Object> product(@PathVariable long id) {
        return db.require(PRODUCT + " WHERE p.id = :id AND p.active", Db.p("id", id), "Produit introuvable");
    }

    /** Recherche dans tout le catalogue. */
    @GetMapping("/api/catalog/search")
    public List<Map<String, Object>> search(@RequestParam String q) {
        if (q == null || q.trim().length() < 2) {
            throw new ApiException("Saisissez au moins 2 caractères");
        }
        return db.list(PRODUCT + """
                 \sWHERE p.active AND c.active AND p.parent_id IS NULL AND (p.name ILIKE '%' || :q || '%' OR p.subtitle ILIKE '%' || :q || '%'
                   OR EXISTS (SELECT 1 FROM product v WHERE v.parent_id = p.id AND v.active AND v.variant ILIKE '%' || :q || '%')
                   OR c.name ILIKE '%' || :q || '%') ORDER BY c.sort, p.sort LIMIT 50""", Db.p("q", q.trim()));
    }

    // ------------------------------------------------------------------ lieux

    private static final String PLACE = """
            \sSELECT pl.id, pl.code, pl.kind, pl.name, pl.city, pl.district, pl.address, pl.latitude, pl.longitude, pl.phone,
                   pl.whatsapp, pl.contact_name, pl.opening_hours, pl.takes_orders, pl.delivers, pl.card_pickup""";

    /**
     * Lieux d'un type (OASIS, BONICI, DABA, PDV ; tous si absent), triés par distance quand la position est donnée.
     * cardPickup=true : points de retrait des ZenCards ; orders=true : restaurants / boutiques qui prennent les commandes.
     */
    @GetMapping("/api/places")
    public List<Map<String, Object>> places(@RequestParam(required = false) String kind, @RequestParam(required = false) Double lat,
                                            @RequestParam(required = false) Double lng, @RequestParam(required = false) Boolean cardPickup,
                                            @RequestParam(required = false) Boolean orders) {
        boolean geo = lat != null && lng != null;
        return db.list(PLACE + (geo ? ", round(CAST(" + Geo.sqlDistance("pl") + " AS numeric), 2) AS distance_km" : ", NULL AS distance_km")
                + """
                 \sFROM place pl WHERE pl.active AND (CAST(:k AS text) IS NULL OR pl.kind = :k)
                   AND (CAST(:cp AS boolean) IS NULL OR pl.card_pickup = :cp) AND (CAST(:o AS boolean) IS NULL OR pl.takes_orders = :o)
                ORDER BY\s""" + (geo ? "distance_km, pl.name" : "pl.kind, pl.name"),
                Db.p("k", kind == null || kind.isBlank() ? null : kind.toUpperCase(), "lat", lat, "lng", lng, "cp", cardPickup, "o", orders));
    }

    @GetMapping("/api/places/{id}")
    public Map<String, Object> place(@PathVariable long id) {
        return db.require(PLACE + ", NULL AS distance_km FROM place pl WHERE pl.id = :id AND pl.active", Db.p("id", id), "Lieu introuvable");
    }

    /** Accueil du client : compte, cartes liées, commande de carte en cours, notifications non lues. */
    @GetMapping("/api/home")
    public Map<String, Object> home() {
        long a = Auth.accountId();
        Map<String, Object> r = db.one("""
                \sSELECT a.first_name, a.last_name, (SELECT count(*) FROM linked_card c WHERE c.account_id = a.id) AS cards,
                       (SELECT count(*) FROM notification n WHERE n.account_id = a.id AND n.read_at IS NULL) AS unread_notifications
                FROM account a WHERE a.id = :a""", Db.p("a", a));
        r.put("hasCard", ((Number) r.get("cards")).longValue() > 0);
        r.put("activeCardOrder", db.one("""
                \sSELECT o.id, o.ref, o.status, o.card_type, pl.name AS pickup_place FROM card_order o JOIN place pl ON pl.id = o.pickup_place_id
                WHERE o.account_id = :a AND o.status IN ('A_PAYER', 'PAYEE', 'EN_PREPARATION', 'PRETE')
                ORDER BY o.created_at DESC LIMIT 1""", Db.p("a", a)));
        r.put("activeOrders", db.count("""
                \sSELECT count(*) FROM app_order WHERE account_id = :a AND status IN ('ENVOYEE', 'ACCEPTEE', 'EN_PREPARATION', 'EN_LIVRAISON', 'PRETE')""",
                Db.p("a", a)));
        return r;
    }
}
