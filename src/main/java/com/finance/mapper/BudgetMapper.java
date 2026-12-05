package com.finance.mapper;

import com.finance.dto.BudgetRequest;
import com.finance.dto.BudgetResponse;
import com.finance.model.Budget;
import java.time.LocalDateTime;
import org.springframework.stereotype.Component;

/**
 * Converts between {@link Budget} database entities and API request/response DTOs.
 */
@Component
public class BudgetMapper {

    /** Builds a new Budget entity from a request DTO and attaches the owning userId. */
    public Budget toEntity(BudgetRequest request, Long userId) {
        Budget budget = new Budget();
        budget.setUserId(userId);
        budget.setMonth(request.month());
        budget.setCategory(request.category().trim());
        budget.setLimitAmount(request.limitAmount());
        budget.setCreatedAt(LocalDateTime.now());
        return budget;
    }

    /** Copies editable fields from a request DTO onto an existing Budget entity. */
    public void apply(BudgetRequest request, Budget budget) {
        budget.setMonth(request.month());
        budget.setCategory(request.category().trim());
        budget.setLimitAmount(request.limitAmount());
    }

    /** Maps a Budget entity to a public API response DTO (hiding internal userId/createdAt). */
    public BudgetResponse toResponse(Budget budget) {
        return new BudgetResponse(
                budget.getId(),
                budget.getMonth(),
                budget.getCategory(),
                budget.getLimitAmount());
    }
}
