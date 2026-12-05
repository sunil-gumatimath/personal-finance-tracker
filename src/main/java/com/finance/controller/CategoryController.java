package com.finance.controller;

import com.finance.dto.CategoryRequest;
import com.finance.dto.CategoryResponse;
import com.finance.model.TransactionType;
import com.finance.security.SessionUser;
import com.finance.service.CategoryService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for managing custom income/expense categories (/api/categories).
 */
@RestController
@RequestMapping("/api/categories")
public class CategoryController {
    private final CategoryService service;

    public CategoryController(CategoryService service) {
        this.service = service;
    }

    /** GET /api/categories — Lists the user's categories, optionally filtered by type (INCOME/EXPENSE). */
    @GetMapping
    public List<CategoryResponse> list(@RequestParam(required = false) TransactionType type,
            HttpSession session) {
        return service.list(SessionUser.id(session), type);
    }

    /** POST /api/categories — Creates a new category with optional hex color (HTTP 201 Created). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryResponse create(@Valid @RequestBody CategoryRequest request, HttpSession session) {
        return service.create(SessionUser.id(session), request);
    }

    /** POST /api/categories/defaults — Inserts any missing default categories for the user. */
    @PostMapping("/defaults")
    public List<CategoryResponse> seedDefaults(HttpSession session) {
        return service.seedDefaults(SessionUser.id(session));
    }

    /**
     * PUT /api/categories/{id} — Updates a category and propagates name changes to existing
     * transactions and recurring rules of the same type.
     */
    @PutMapping("/{id}")
    public CategoryResponse update(@PathVariable Long id, @Valid @RequestBody CategoryRequest request,
            HttpSession session) {
        return service.update(SessionUser.id(session), id, request);
    }

    /** DELETE /api/categories/{id} — Deletes a category owned by the logged-in user (HTTP 204). */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, HttpSession session) {
        service.delete(SessionUser.id(session), id);
    }
}
