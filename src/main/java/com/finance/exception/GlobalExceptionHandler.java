package com.finance.exception;

import com.fasterxml.jackson.databind.exc.InvalidFormatException;
import com.finance.dto.ApiErrorResponse;
import com.finance.model.RecurringFrequency;
import com.finance.model.TransactionType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * Central error translator for all REST controllers.
 * Converts thrown Java exceptions into consistent JSON {@link ApiErrorResponse} payloads.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    /** Handles custom application errors (400, 401, 404, 409) using their attached HTTP status. */
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiErrorResponse> handleApiException(ApiException e) {
        return build(e.getStatus(), e.getMessage());
    }

    /** Translates Bean Validation (@Valid) failures into HTTP 400 Bad Request with the first field message. */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(MethodArgumentNotValidException e) {
        String message = e.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getDefaultMessage())
                .findFirst()
                .orElse("Validation failed");
        return build(HttpStatus.BAD_REQUEST, message);
    }

    /** Translates invalid query/path parameter conversions (such as invalid enum values) into HTTP 400. */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException e) {
        if (e.getRequiredType() == TransactionType.class) {
            return build(HttpStatus.BAD_REQUEST, "Type must be INCOME or EXPENSE");
        }
        if (e.getRequiredType() == RecurringFrequency.class) {
            return build(HttpStatus.BAD_REQUEST, "Frequency must be DAILY, WEEKLY, MONTHLY, or YEARLY");
        }
        return build(HttpStatus.BAD_REQUEST, "Invalid parameter: " + e.getName());
    }

    /** Translates database unique-constraint failures into HTTP 409 Conflict. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrity(DataIntegrityViolationException e) {
        return build(HttpStatus.CONFLICT, "That record already exists");
    }

    /** Translates invalid/missing JSON request bodies (including bad enum values) into HTTP 400 Bad Request. */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiErrorResponse> handleUnreadableBody(HttpMessageNotReadableException e) {
        if (e.getCause() instanceof InvalidFormatException ife) {
            if (ife.getTargetType() == TransactionType.class) {
                return build(HttpStatus.BAD_REQUEST, "Type must be INCOME or EXPENSE");
            }
            if (ife.getTargetType() == RecurringFrequency.class) {
                return build(HttpStatus.BAD_REQUEST, "Frequency must be DAILY, WEEKLY, MONTHLY, or YEARLY");
            }
        }
        return build(HttpStatus.BAD_REQUEST, "Request body is missing or malformed");
    }

    /** Translates unknown routes/missing static resources into HTTP 404 Not Found. */
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleMissingResource(NoResourceFoundException e) {
        return build(HttpStatus.NOT_FOUND, "Not found");
    }

    /** Catches any unhandled server errors, logs the stack trace, and returns a safe HTTP 500 JSON error. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpected(Exception e) {
        log.error("Unexpected error", e);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong");
    }

    /** Builds the standardized JSON error response with HTTP status code, reason phrase, and message. */
    private ResponseEntity<ApiErrorResponse> build(HttpStatus status, String message) {
        return ResponseEntity.status(status)
                .body(new ApiErrorResponse(status.value(), status.getReasonPhrase(), message));
    }
}
