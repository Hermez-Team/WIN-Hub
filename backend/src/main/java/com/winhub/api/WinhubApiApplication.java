package com.winhub.api;

import com.winhub.api.payment.paymob.PaymobProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
@EnableConfigurationProperties(PaymobProperties.class)
public class WinhubApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(WinhubApiApplication.class, args);
    }
}
