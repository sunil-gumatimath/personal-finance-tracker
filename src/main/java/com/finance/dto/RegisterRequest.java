package com.finance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Username must be 3-40 characters")
        @Size(min = 3, max = 40, message = "Username must be 3-40 characters")
        String username,
        @NotNull(message = "Password must be at least 6 characters")
        @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
        String password) {
}
