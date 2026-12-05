package com.finance.dto;

import java.math.BigDecimal;

public record BudgetResponse(Long id, String month, String category, BigDecimal limitAmount) {
}
