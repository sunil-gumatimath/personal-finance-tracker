package com.finance.dto;

import com.finance.model.TransactionType;

public record CategoryResponse(Long id, TransactionType type, String name, String color) {
}
