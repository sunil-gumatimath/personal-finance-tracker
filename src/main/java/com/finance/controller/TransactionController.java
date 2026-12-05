package com.finance.controller;

import com.finance.dto.TransactionRequest;
import com.finance.dto.TransactionResponse;
import com.finance.security.SessionUser;
import com.finance.service.TransactionService;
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for CRUD operations on income and expense transactions (/api/transactions).
 */
@RestController
@RequestMapping("/api/transactions")
public class TransactionController {
    private final TransactionService service;

    public TransactionController(TransactionService service) {
        this.service = service;
    }

    /** GET /api/transactions — Lists all transactions for the logged-in user, newest first. */
    @GetMapping
    public List<TransactionResponse> list(HttpSession session) {
        return service.list(SessionUser.id(session));
    }

    /** GET /api/transactions/{id} — Fetches a single transaction owned by the logged-in user. */
    @GetMapping("/{id}")
    public TransactionResponse get(@PathVariable Long id, HttpSession session) {
        return service.get(SessionUser.id(session), id);
    }

    /** POST /api/transactions — Validates and creates a new transaction (HTTP 201 Created). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TransactionResponse create(@Valid @RequestBody TransactionRequest request,
            HttpSession session) {
        return service.create(SessionUser.id(session), request);
    }

    /** PUT /api/transactions/{id} — Updates an existing transaction owned by the logged-in user. */
    @PutMapping("/{id}")
    public TransactionResponse update(@PathVariable Long id, @Valid @RequestBody TransactionRequest request,
            HttpSession session) {
        return service.update(SessionUser.id(session), id, request);
    }

    /** DELETE /api/transactions/{id} — Deletes a transaction owned by the logged-in user (HTTP 204). */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, HttpSession session) {
        service.delete(SessionUser.id(session), id);
    }
}
