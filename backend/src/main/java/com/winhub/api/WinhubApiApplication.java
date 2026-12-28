package com.winhub.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class WinhubApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(WinhubApiApplication.class, args);
    }
}
