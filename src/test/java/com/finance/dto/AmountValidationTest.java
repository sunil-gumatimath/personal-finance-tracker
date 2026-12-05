package com.finance.dto;

import static org.junit.jupiter.api.Assertions.assertTrue;

import com.finance.model.RecurringFrequency;
import com.finance.model.TransactionType;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class AmountValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void rejectsAmountsWithMoreThanTwoDecimalPlaces() {
        assertTrue(hasViolation(new TransactionRequest(TransactionType.INCOME, "Salary",
                new BigDecimal("10.999"), LocalDate.of(2026, 12, 1), null), "amount"));
        assertTrue(hasViolation(new BudgetRequest("2026-12", "Groceries",
                new BigDecimal("10.999")), "limitAmount"));
        assertTrue(hasViolation(new RecurringTransactionRequest("Rent", TransactionType.EXPENSE, "Rent",
                new BigDecimal("10.999"), RecurringFrequency.MONTHLY, LocalDate.of(2026, 12, 1), true, null), "amount"));
    }

    @Test
    void rejectsAmountsTooLargeForDecimal1912() {
        assertTrue(hasViolation(new TransactionRequest(TransactionType.INCOME, "Salary",
                new BigDecimal("123456789012345678.99"), LocalDate.of(2026, 12, 1), null), "amount"));
    }

    @Test
    void acceptsTwoDecimalPlaces() {
        var request = new TransactionRequest(TransactionType.INCOME, "Salary",
                new BigDecimal("10.99"), LocalDate.of(2026, 12, 1), null);
        assertTrue(validator.validate(request).stream()
                .noneMatch(v -> v.getPropertyPath().toString().equals("amount")));
    }

    private boolean hasViolation(Object bean, String path) {
        return validator.validate(bean).stream()
                .anyMatch(v -> v.getPropertyPath().toString().equals(path));
    }
}
