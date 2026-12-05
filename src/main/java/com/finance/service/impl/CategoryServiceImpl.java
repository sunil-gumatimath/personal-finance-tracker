package com.finance.service.impl;

import com.finance.dto.CategoryRequest;
import com.finance.dto.CategoryResponse;
import com.finance.exception.BadRequestException;
import com.finance.exception.ConflictException;
import com.finance.exception.ResourceNotFoundException;
import com.finance.mapper.CategoryMapper;
import com.finance.model.Category;
import com.finance.model.TransactionType;
import com.finance.repository.BudgetRepository;
import com.finance.repository.CategoryRepository;
import com.finance.repository.RecurringTransactionRepository;
import com.finance.repository.TransactionRepository;
import com.finance.service.CategoryService;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business logic for managing user categories, seeding defaults, and cascading category renames.
 */
@Service
public class CategoryServiceImpl implements CategoryService {
    private static final List<CategorySeed> DEFAULT_SEEDS = List.of(
            new CategorySeed(TransactionType.INCOME, "Salary", "#146c43"),
            new CategorySeed(TransactionType.INCOME, "Freelance", "#0d9488"),
            new CategorySeed(TransactionType.EXPENSE, "Rent", "#b02a37"),
            new CategorySeed(TransactionType.EXPENSE, "Groceries", "#2563eb"),
            new CategorySeed(TransactionType.EXPENSE, "Dining", "#d97706"),
            new CategorySeed(TransactionType.EXPENSE, "Transport", "#7c3aed"),
            new CategorySeed(TransactionType.EXPENSE, "Utilities", "#0284c7"),
            new CategorySeed(TransactionType.EXPENSE, "Shopping", "#db2777"),
            new CategorySeed(TransactionType.EXPENSE, "Health", "#059669"),
            new CategorySeed(TransactionType.EXPENSE, "Entertainment", "#9333ea"));

    private final CategoryRepository repository;
    private final TransactionRepository transactions;
    private final RecurringTransactionRepository recurring;
    private final BudgetRepository budgets;
    private final CategoryMapper mapper;

    public CategoryServiceImpl(
            CategoryRepository repository,
            TransactionRepository transactions,
            RecurringTransactionRepository recurring,
            BudgetRepository budgets,
            CategoryMapper mapper) {
        this.repository = repository;
        this.transactions = transactions;
        this.recurring = recurring;
        this.budgets = budgets;
        this.mapper = mapper;
    }

    /** Lists all categories for the user, optionally filtered by INCOME or EXPENSE. */
    @Override
    public List<CategoryResponse> list(Long userId, TransactionType type) {
        List<Category> items = (type == null)
                ? repository.findAllByUserIdOrderByTypeAscNameAsc(userId)
                : repository.findAllByUserIdAndTypeOrderByNameAsc(userId, type);
        return items.stream().map(mapper::toResponse).toList();
    }

    /** Checks case-insensitive uniqueness per type, resolves default color if blank, and creates the category. */
    @Override
    public CategoryResponse create(Long userId, CategoryRequest request) {
        String color = resolveColor(request.type(), request.color());
        String name = request.name().trim();
        if (repository.existsByUserIdAndTypeAndNameIgnoreCase(userId, request.type(), name)) {
            throw new ConflictException("That category already exists");
        }
        return mapper.toResponse(save(mapper.toEntity(request, userId, color)));
    }

    /**
     * Updates a category inside a transaction. Renames bulk-update matching transactions,
     * recurring rules, and (for expenses) budgets so historical records stay in sync.
     * Changing the type is rejected: it would orphan those records.
     */
    @Override
    @Transactional
    public CategoryResponse update(Long userId, Long id, CategoryRequest request) {
        Category category = require(userId, id);
        String color = resolveColor(request.type(), request.color());
        TransactionType oldType = category.getType();
        String oldName = category.getName();
        String newName = request.name().trim();

        if (request.type() != oldType) {
            throw new BadRequestException("Category type cannot be changed");
        }
        if (repository.existsByUserIdAndTypeAndNameIgnoreCaseAndIdNot(
                userId, request.type(), newName, id)) {
            throw new ConflictException("That category already exists");
        }

        mapper.apply(request, category, color);
        Category saved = save(category);

        if (oldType == saved.getType() && !oldName.equals(saved.getName())) {
            transactions.renameCategory(userId, oldType, oldName, saved.getName());
            recurring.renameCategory(userId, oldType, oldName, saved.getName());
            if (oldType == TransactionType.EXPENSE) {
                budgets.renameCategory(userId, oldName, saved.getName());
            }
        }
        return mapper.toResponse(saved);
    }

    /** Deletes a category owned by the user. */
    @Override
    public void delete(Long userId, Long id) {
        repository.delete(require(userId, id));
    }

    /** Inserts any built-in default categories not yet present for the user, then returns the full list. */
    @Override
    @Transactional
    public List<CategoryResponse> seedDefaults(Long userId) {
        for (CategorySeed seed : DEFAULT_SEEDS) {
            if (!repository.existsByUserIdAndTypeAndNameIgnoreCase(userId, seed.type(), seed.name())) {
                Category category = mapper.toEntity(
                        new CategoryRequest(seed.type(), seed.name(), seed.color()),
                        userId,
                        seed.color());
                repository.save(category);
            }
        }
        return list(userId, null);
    }

    /** Flushes immediately so unique-constraint violations throw ConflictException (409). */
    private Category save(Category category) {
        try {
            return repository.saveAndFlush(category);
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("That category already exists");
        }
    }

    /** Fetches a category owned by the user or throws 404 Not Found. */
    private Category require(Long userId, Long id) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
    }

    /** Normalizes the hex color or falls back to green (INCOME) / blue (EXPENSE) when blank. */
    private String resolveColor(TransactionType type, String rawColor) {
        String color = rawColor == null ? "" : rawColor.trim();
        if (color.isEmpty()) {
            return type == TransactionType.INCOME ? "#146c43" : "#2563eb";
        }
        return color.toLowerCase();
    }

    private record CategorySeed(TransactionType type, String name, String color) {
    }
}
