package com.finance.exception;

import org.springframework.http.HttpStatus;

/** Thrown when login fails or no authenticated session is present (HTTP 401). */
public class UnauthorizedException extends ApiException {
    public UnauthorizedException(String message) {
        super(HttpStatus.UNAUTHORIZED, message);
    }
}
