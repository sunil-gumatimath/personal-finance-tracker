package com.finance.dto;

import com.finance.model.RecurringFrequency;
import com.finance.model.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDate;

public record RecurringTransactionResponse(
        Long id,
        String title,
        TransactionType type,
        String category,
        BigDecimal amount,
        RecurringFrequency frequency,
        LocalDate nextDate,
        boolean active,
        String note) {
}
