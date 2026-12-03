package tg.zener.famili;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import tg.zener.famili.accounts.OtpService;
import tg.zener.famili.catalog.Geo;
import tg.zener.famili.common.ApiException;
import tg.zener.famili.zener.ZenerClient;

class FormatsTest {

    @Test
    void phoneNumbers() {
        assertEquals("+22890000001", OtpService.phone("90 00 00 01"));
        assertEquals("+22890000001", OtpService.phone("0022890000001"));
        assertEquals("+22997000001", OtpService.phone("+229 97 00 00 01"));
        assertThrows(ApiException.class, () -> OtpService.phone("1234"));
        assertThrows(ApiException.class, () -> OtpService.phone("+33612345678"));
    }

    @Test
    void cardDigits() {
        assertEquals("601128474410", ZenerClient.digits("6011 2847 4410"));
    }

    @Test
    void distance() {
        // Agoè 2 Lions → Ramatou (Lomé) : une dizaine de kilomètres
        double km = Geo.km(6.2265, 1.2097, 6.1419, 1.2076);
        assertTrue(km > 9 && km < 10, "distance " + km);
    }
}
