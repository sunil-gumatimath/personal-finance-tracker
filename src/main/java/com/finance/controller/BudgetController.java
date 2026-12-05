package com.finance.controller;

import com.finance.dto.BudgetRequest;
import com.finance.dto.BudgetResponse;
import com.finance.security.SessionUser;
import com.finance.service.BudgetService;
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
 * REST endpoints for managing monthly spending budgets per category (/api/budgets).
 * All endpoints scope data to the currently logged-in user via {@link SessionUser#id(HttpSession)}.
 */
@RestController
@RequestMapping("/api/budgets")
public class BudgetController {
    private final BudgetService service;

    public BudgetController(BudgetService service) {
        this.service = service;
    }

    /** GET /api/budgets — Lists the user's budgets, optionally filtered by month (YYYY-MM). */
    @GetMapping
    public List<BudgetResponse> list(@RequestParam(required = false) String month,
            HttpSession session) {
        return service.list(SessionUser.id(session), month);
    }

    /** POST /api/budgets — Creates a new monthly budget limit for a category (HTTP 201 Created). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public BudgetResponse create(@Valid @RequestBody BudgetRequest request, HttpSession session) {
        return service.create(SessionUser.id(session), request);
    }

    /** PUT /api/budgets/{id} — Updates an existing budget owned by the logged-in user. */
    @PutMapping("/{id}")
    public BudgetResponse update(@PathVariable Long id, @Valid @RequestBody BudgetRequest request,
            HttpSession session) {
        return service.update(SessionUser.id(session), id, request);
    }

    /** DELETE /api/budgets/{id} — Deletes a budget owned by the logged-in user (HTTP 204). */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, HttpSession session) {
        service.delete(SessionUser.id(session), id);
    }
}
