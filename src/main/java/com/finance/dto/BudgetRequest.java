package com.finance.dto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record BudgetRequest(
        @NotBlank(message = "Month must look like YYYY-MM")
        @Pattern(regexp = "\\d{4}-(0[1-9]|1[0-2])", message = "Month must look like YYYY-MM")
        String month,
        @NotBlank(message = "Category is required")
        @Size(max = 40, message = "Category must be 40 characters or fewer")
        String category,
        @NotNull(message = "Limit must be greater than 0")
        @Positive(message = "Limit must be greater than 0")
        @Digits(integer = 17, fraction = 2, message = "Limit must have at most 2 decimal places")
        BigDecimal limitAmount) {
}
