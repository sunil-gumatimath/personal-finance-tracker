package com.finance.dto;

import com.finance.model.TransactionType;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TransactionRequest(
        @NotNull(message = "Type must be INCOME or EXPENSE")
        TransactionType type,
        @NotBlank(message = "Category is required")
        @Size(max = 255, message = "Category must be 255 characters or fewer")
        String category,
        @NotNull(message = "Amount must be greater than 0")
        @Positive(message = "Amount must be greater than 0")
        @Digits(integer = 17, fraction = 2, message = "Amount must have at most 2 decimal places")
        BigDecimal amount,
        @NotNull(message = "Date is required")
        @PastOrPresent(message = "Date cannot be in the future")
        LocalDate date,
        @Size(max = 255, message = "Note must be 255 characters or fewer")
        String note) {
}
