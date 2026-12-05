package com.finance.dto;

import com.finance.model.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
        @NotNull(message = "Type must be INCOME or EXPENSE")
        TransactionType type,
        @NotBlank(message = "Category name is required")
        @Size(max = 40, message = "Category name must be 40 characters or fewer")
        String name,
        @Pattern(regexp = "^$|^\\s*#[0-9a-fA-F]{6}\\s*$", message = "Color must be a hex value like #146c43")
        String color) {
}
