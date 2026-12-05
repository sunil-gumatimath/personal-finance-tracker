package com.finance.exception;

import org.springframework.http.HttpStatus;

/** Thrown when a requested record does not exist or does not belong to the logged-in user (HTTP 404). */
public class ResourceNotFoundException extends ApiException {
    public ResourceNotFoundException(String message) {
        super(HttpStatus.NOT_FOUND, message);
    }
}
