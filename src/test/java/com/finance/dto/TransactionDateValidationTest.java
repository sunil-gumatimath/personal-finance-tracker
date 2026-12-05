package com.finance.dto;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.finance.model.TransactionType;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class TransactionDateValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void acceptsTodayAndPastDates() {
        LocalDate today = LocalDate.now();
        assertFalse(hasDateViolation(today));
        assertFalse(hasDateViolation(today.minusDays(1)));
    }

    @Test
    void rejectsFutureDates() {
        LocalDate tomorrow = LocalDate.now().plusDays(1);
        assertTrue(hasDateViolation(tomorrow));
    }

    private boolean hasDateViolation(LocalDate date) {
        var request = new TransactionRequest(
                TransactionType.EXPENSE,
                "Groceries",
                new BigDecimal("25.00"),
                date,
                null);
        return validator.validate(request).stream()
                .anyMatch(v -> v.getPropertyPath().toString().equals("date"));
    }
}
