package com.finance.exception;

import org.springframework.http.HttpStatus;

/**
 * Base runtime exception carrying an HTTP status code for {@link GlobalExceptionHandler}.
 */
public class ApiException extends RuntimeException {
    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    /** Returns the HTTP status code to send back to the client. */
    public HttpStatus getStatus() {
        return status;
    }
}
