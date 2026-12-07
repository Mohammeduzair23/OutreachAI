package com.outreachai;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class OutreachAiApplication {
    public static void main(String[] args) {
        SpringApplication.run(OutreachAiApplication.class, args);
    }
}
