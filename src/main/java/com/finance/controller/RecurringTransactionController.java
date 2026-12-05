package com.finance.controller;

import com.finance.dto.RecurringTransactionRequest;
import com.finance.dto.RecurringTransactionResponse;
import com.finance.security.SessionUser;
import com.finance.service.RecurringTransactionService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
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
 * REST endpoints for managing recurring transaction templates (/api/recurring)
 * and triggering scheduled or manual occurrences.
 */
@RestController
@RequestMapping("/api/recurring")
public class RecurringTransactionController {
    private final RecurringTransactionService service;

    public RecurringTransactionController(RecurringTransactionService service) {
        this.service = service;
    }

    /** GET /api/recurring — Lists all recurring templates for the user (active first, then by nextDate). */
    @GetMapping
    public List<RecurringTransactionResponse> list(HttpSession session) {
        return service.list(SessionUser.id(session));
    }

    /** POST /api/recurring — Creates a new recurring transaction template (HTTP 201 Created). */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RecurringTransactionResponse create(@Valid @RequestBody RecurringTransactionRequest request,
            HttpSession session) {
        return service.create(SessionUser.id(session), request);
    }

    /** PUT /api/recurring/{id} — Updates an existing recurring transaction template. */
    @PutMapping("/{id}")
    public RecurringTransactionResponse update(@PathVariable Long id,
            @Valid @RequestBody RecurringTransactionRequest request, HttpSession session) {
        return service.update(SessionUser.id(session), id, request);
    }

    /** POST /api/recurring/{id}/toggle — Pauses or resumes a recurring rule by flipping its active flag. */
    @PostMapping("/{id}/toggle")
    public RecurringTransactionResponse toggle(@PathVariable Long id, HttpSession session) {
        return service.toggle(SessionUser.id(session), id);
    }

    /** POST /api/recurring/{id}/run — Immediately logs one transaction from the template and advances nextDate. */
    @PostMapping("/{id}/run")
    public RecurringTransactionResponse runNow(@PathVariable Long id, HttpSession session) {
        return service.runNow(SessionUser.id(session), id);
    }

    /**
     * POST /api/recurring/process-due — Logs all active recurring items whose nextDate is today or earlier,
     * returning {@code {"logged": count}}.
     */
    @PostMapping("/process-due")
    public Map<String, Integer> processDue(HttpSession session) {
        int logged = service.processDue(SessionUser.id(session));
        return Map.of("logged", logged);
    }

    /** DELETE /api/recurring/{id} — Deletes a recurring transaction template (HTTP 204). */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, HttpSession session) {
        service.delete(SessionUser.id(session), id);
    }
}
