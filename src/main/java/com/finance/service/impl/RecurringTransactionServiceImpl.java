package com.finance.service.impl;

import com.finance.dto.RecurringTransactionRequest;
import com.finance.dto.RecurringTransactionResponse;
import com.finance.dto.TransactionRequest;
import com.finance.exception.ResourceNotFoundException;
import com.finance.mapper.RecurringTransactionMapper;
import com.finance.model.RecurringTransaction;
import com.finance.repository.RecurringTransactionRepository;
import com.finance.service.RecurringTransactionService;
import com.finance.service.TransactionService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business logic for recurring transaction templates and converting due templates into real transactions.
 */
@Service
public class RecurringTransactionServiceImpl implements RecurringTransactionService {
    private final RecurringTransactionRepository repository;
    private final RecurringTransactionMapper mapper;
    private final TransactionService transactions;

    public RecurringTransactionServiceImpl(
            RecurringTransactionRepository repository,
            RecurringTransactionMapper mapper,
            TransactionService transactions) {
        this.repository = repository;
        this.mapper = mapper;
        this.transactions = transactions;
    }

    /** Lists all recurring rules for the user, with active rules first ordered by nextDate. */
    @Override
    public List<RecurringTransactionResponse> list(Long userId) {
        return repository.findAllByUserIdOrderByActiveDescNextDateAscIdDesc(userId).stream()
                .map(mapper::toResponse)
                .toList();
    }

    /** Saves a new recurring transaction template. */
    @Override
    public RecurringTransactionResponse create(Long userId, RecurringTransactionRequest request) {
        RecurringTransaction item = mapper.toEntity(request, userId);
        return mapper.toResponse(repository.save(item));
    }

    /** Updates an existing recurring template owned by the user. */
    @Override
    public RecurringTransactionResponse update(Long userId, Long id, RecurringTransactionRequest request) {
        RecurringTransaction item = require(userId, id);
        mapper.apply(request, item);
        return mapper.toResponse(repository.save(item));
    }

    /** Switches a recurring template between active and paused states. */
    @Override
    public RecurringTransactionResponse toggle(Long userId, Long id) {
        RecurringTransaction item = require(userId, id);
        item.setActive(!item.isActive());
        return mapper.toResponse(repository.save(item));
    }

    /**
     * Manually creates one real transaction from the template right now and advances its nextDate
     * inside a single database transaction.
     */
    @Override
    @Transactional
    public RecurringTransactionResponse runNow(Long userId, Long id) {
        RecurringTransaction item = require(userId, id);
        logOccurrence(userId, item);
        return mapper.toResponse(repository.save(item));
    }

    /**
     * Finds all active templates due on or before today, logs every missed occurrence,
     * advances their nextDate past today, and returns how many were logged.
     */
    @Override
    @Transactional
    public int processDue(Long userId) {
        LocalDate today = LocalDate.now();
        List<RecurringTransaction> due =
                repository.findAllByUserIdAndActiveTrueAndNextDateLessThanEqualOrderByNextDateAsc(
                        userId, today);
        int logged = 0;
        // shortcut: caps one call at 1000 occurrences so a long-neglected daily schedule cannot monopolize a request; later calls catch up the rest.
        for (RecurringTransaction item : due) {
            while (!item.getNextDate().isAfter(today) && logged < 1000) {
                logOccurrence(userId, item);
                logged++;
            }
            repository.save(item);
            if (logged >= 1000) {
                break;
            }
        }
        return logged;
    }

    /** Deletes a recurring template owned by the user. */
    @Override
    public void delete(Long userId, Long id) {
        repository.delete(require(userId, id));
    }

    /** Delegates to TransactionService to create the real transaction, then advances nextDate. */
    private void logOccurrence(Long userId, RecurringTransaction item) {
        String note = (item.getNote() == null || item.getNote().isBlank())
                ? item.getTitle()
                : item.getNote().trim();
        transactions.create(userId, new TransactionRequest(
                item.getType(),
                item.getCategory(),
                item.getAmount(),
                item.getNextDate(),
                note));
        item.setNextDate(item.getFrequency().nextOccurrence(item.getNextDate()));
    }

    /** Fetches a recurring template owned by the user or throws 404 Not Found. */
    private RecurringTransaction require(Long userId, Long id) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Recurring transaction not found"));
    }
}
