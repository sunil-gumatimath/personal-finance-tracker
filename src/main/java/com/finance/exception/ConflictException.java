package com.finance.exception;

import org.springframework.http.HttpStatus;

/** Thrown when creating/updating a duplicate record such as username, category, or budget (HTTP 409). */
public class ConflictException extends ApiException {
    public ConflictException(String message) {
        super(HttpStatus.CONFLICT, message);
    }
}
