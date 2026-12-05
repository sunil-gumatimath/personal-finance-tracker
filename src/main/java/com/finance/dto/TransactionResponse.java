package com.finance.dto;

import com.finance.model.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TransactionResponse(
        Long id,
        TransactionType type,
        String category,
        BigDecimal amount,
        LocalDate date,
        String note) {
}
