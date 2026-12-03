package tg.zener.famili.catalog;

/** Distances à vol d'oiseau (km). */
public final class Geo {

    private Geo() {}

    /** Expression SQL de la distance entre (:lat, :lng) et les colonnes latitude / longitude de l'alias donné. */
    public static String sqlDistance(String alias) {
        return "6371 * acos(least(1, cos(radians(CAST(:lat AS double precision))) * cos(radians(" + alias + ".latitude))"
                + " * cos(radians(" + alias + ".longitude) - radians(CAST(:lng AS double precision)))"
                + " + sin(radians(CAST(:lat AS double precision))) * sin(radians(" + alias + ".latitude))))";
    }

    public static double km(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
