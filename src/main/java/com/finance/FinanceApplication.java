package com.finance;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Entry point for the Personal Finance Spring Boot application.
 * Bootstraps Spring's component scan, embedded web server, and JPA/database setup.
 */
@SpringBootApplication
public class FinanceApplication {
    /** Starts the Spring Boot application. */
    public static void main(String[] args) {
        SpringApplication.run(FinanceApplication.class, args);
    }
}
