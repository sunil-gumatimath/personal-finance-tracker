package com.finance.exception;

import org.springframework.http.HttpStatus;

/** Thrown when user input fails validation (maps to HTTP 400 Bad Request). */
public class BadRequestException extends ApiException {
    public BadRequestException(String message) {
        super(HttpStatus.BAD_REQUEST, message);
    }
}
