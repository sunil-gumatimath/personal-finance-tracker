package com.finance.dto;

import com.finance.model.RecurringFrequency;
import com.finance.model.TransactionType;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record RecurringTransactionRequest(
        @NotBlank(message = "Title is required")
        @Size(max = 80, message = "Title must be 80 characters or fewer")
        String title,
        @NotNull(message = "Type must be INCOME or EXPENSE")
        TransactionType type,
        @NotBlank(message = "Category is required")
        @Size(max = 40, message = "Category must be 40 characters or fewer")
        String category,
        @NotNull(message = "Amount must be greater than 0")
        @Positive(message = "Amount must be greater than 0")
        @Digits(integer = 17, fraction = 2, message = "Amount must have at most 2 decimal places")
        BigDecimal amount,
        @NotNull(message = "Frequency must be DAILY, WEEKLY, MONTHLY, or YEARLY")
        RecurringFrequency frequency,
        @NotNull(message = "Next date is required")
        LocalDate nextDate,
        Boolean active,
        @Size(max = 255, message = "Note must be 255 characters or fewer")
        String note) {
}
