package com.finance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PasswordChangeRequest(
        @NotBlank(message = "Current password is required")
        String currentPassword,
        @NotNull(message = "New password must be at least 6 characters")
        @Size(min = 6, max = 100, message = "New password must be at least 6 characters")
        String newPassword) {
}
