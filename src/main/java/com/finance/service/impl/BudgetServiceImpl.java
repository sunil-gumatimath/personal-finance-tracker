package com.finance.service.impl;

import com.finance.dto.BudgetRequest;
import com.finance.dto.BudgetResponse;
import com.finance.exception.ConflictException;
import com.finance.exception.ResourceNotFoundException;
import com.finance.mapper.BudgetMapper;
import com.finance.model.Budget;
import com.finance.repository.BudgetRepository;
import com.finance.service.BudgetService;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/**
 * Business logic for creating, listing, updating, and deleting monthly category budgets.
 */
@Service
public class BudgetServiceImpl implements BudgetService {
    private final BudgetRepository repository;
    private final BudgetMapper mapper;

    public BudgetServiceImpl(BudgetRepository repository, BudgetMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    /** Returns all budgets for the user (or only for a specific YYYY-MM month if provided). */
    @Override
    public List<BudgetResponse> list(Long userId, String month) {
        List<Budget> budgets = (month == null || month.isBlank())
                ? repository.findAllByUserIdOrderByMonthDescCategory(userId)
                : repository.findAllByUserIdAndMonthOrderByCategory(userId, month);
        return budgets.stream().map(mapper::toResponse).toList();
    }

    /** Ensures no duplicate budget exists for that category/month and saves it. */
    @Override
    public BudgetResponse create(Long userId, BudgetRequest request) {
        if (repository.existsByUserIdAndCategoryAndMonth(
                userId, request.category().trim(), request.month())) {
            throw new ConflictException("A budget already exists for that category and month");
        }
        return mapper.toResponse(save(mapper.toEntity(request, userId)));
    }

    /** Loads the user's budget, applies changes, and persists them. */
    @Override
    public BudgetResponse update(Long userId, Long id, BudgetRequest request) {
        Budget budget = require(userId, id);
        mapper.apply(request, budget);
        return mapper.toResponse(save(budget));
    }

    /** Deletes the budget after confirming it exists and belongs to the user. */
    @Override
    public void delete(Long userId, Long id) {
        repository.delete(require(userId, id));
    }

    /** Flushes changes immediately so DB unique-constraint errors are caught and mapped to HTTP 409. */
    private Budget save(Budget budget) {
        try {
            return repository.saveAndFlush(budget);
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("A budget already exists for that category and month");
        }
    }

    /** Fetches a budget owned by the user or throws 404 Not Found. */
    private Budget require(Long userId, Long id) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Budget not found"));
    }
}
