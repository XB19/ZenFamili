package tg.zener.famili;

import java.util.TimeZone;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class ZenFamiliApplication {

    public static void main(String[] args) {
        // journées et heures au fuseau du Togo (current_date, rapports, délais)
        TimeZone.setDefault(TimeZone.getTimeZone(System.getenv().getOrDefault("APP_TIMEZONE", "Africa/Lome")));
        SpringApplication.run(ZenFamiliApplication.class, args);
    }
}
