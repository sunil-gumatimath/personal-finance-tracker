package com.finance.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.finance.dto.CategoryRequest;
import com.finance.exception.BadRequestException;
import com.finance.mapper.CategoryMapper;
import com.finance.model.Category;
import com.finance.model.TransactionType;
import com.finance.repository.BudgetRepository;
import com.finance.repository.CategoryRepository;
import com.finance.repository.RecurringTransactionRepository;
import com.finance.repository.TransactionRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class CategoryServiceImplTest {

    @Test
    void renamingExpenseCategoryAlsoRenamesBudgets() {
        CategoryRepository repository = mock(CategoryRepository.class);
        TransactionRepository transactions = mock(TransactionRepository.class);
        RecurringTransactionRepository recurring = mock(RecurringTransactionRepository.class);
        BudgetRepository budgets = mock(BudgetRepository.class);
        CategoryServiceImpl service = new CategoryServiceImpl(
                repository, transactions, recurring, budgets, new CategoryMapper());

        Category category = new Category();
        category.setId(1L);
        category.setUserId(7L);
        category.setType(TransactionType.EXPENSE);
        category.setName("Groceries");
        category.setColor("#111111");
        when(repository.findByIdAndUserId(1L, 7L)).thenReturn(Optional.of(category));
        when(repository.saveAndFlush(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));

        var response = service.update(7L, 1L,
                new CategoryRequest(TransactionType.EXPENSE, "Food", "#222222"));

        assertEquals("Food", response.name());
        verify(transactions).renameCategory(7L, TransactionType.EXPENSE, "Groceries", "Food");
        verify(recurring).renameCategory(7L, TransactionType.EXPENSE, "Groceries", "Food");
        verify(budgets).renameCategory(7L, "Groceries", "Food");
    }

    @Test
    void changingCategoryTypeIsRejected() {
        CategoryRepository repository = mock(CategoryRepository.class);
        TransactionRepository transactions = mock(TransactionRepository.class);
        RecurringTransactionRepository recurring = mock(RecurringTransactionRepository.class);
        BudgetRepository budgets = mock(BudgetRepository.class);
        CategoryServiceImpl service = new CategoryServiceImpl(
                repository, transactions, recurring, budgets, new CategoryMapper());

        Category category = new Category();
        category.setId(1L);
        category.setUserId(7L);
        category.setType(TransactionType.EXPENSE);
        category.setName("Groceries");
        category.setColor("#111111");
        when(repository.findByIdAndUserId(1L, 7L)).thenReturn(Optional.of(category));

        assertThrows(BadRequestException.class, () -> service.update(7L, 1L,
                new CategoryRequest(TransactionType.INCOME, "Groceries", "#111111")));
        verify(transactions, never()).renameCategory(any(), any(), any(), any());
        verify(recurring, never()).renameCategory(any(), any(), any(), any());
        verify(budgets, never()).renameCategory(any(), any(), any());
    }
}
