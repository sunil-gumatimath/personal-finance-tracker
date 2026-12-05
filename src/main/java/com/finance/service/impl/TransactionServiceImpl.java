package com.finance.service.impl;

import com.finance.dto.TransactionRequest;
import com.finance.dto.TransactionResponse;
import com.finance.exception.ResourceNotFoundException;
import com.finance.mapper.TransactionMapper;
import com.finance.model.Transaction;
import com.finance.repository.TransactionRepository;
import com.finance.service.TransactionService;
import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Business logic for validating, listing, creating, updating, and deleting transactions.
 */
@Service
public class TransactionServiceImpl implements TransactionService {
    private final TransactionRepository repository;
    private final TransactionMapper mapper;

    public TransactionServiceImpl(TransactionRepository repository, TransactionMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    /** Returns all transactions belonging to the user, ordered from newest date/ID to oldest. */
    @Override
    public List<TransactionResponse> list(Long userId) {
        return repository.findAllByUserIdOrderByDateDescIdDesc(userId).stream()
                .map(mapper::toResponse)
                .toList();
    }

    /** Fetches a single transaction owned by the user as a response DTO. */
    @Override
    public TransactionResponse get(Long userId, Long id) {
        return mapper.toResponse(require(userId, id));
    }

    /** Attaches the userId owner, saves to DB, and returns the saved DTO. */
    @Override
    public TransactionResponse create(Long userId, TransactionRequest request) {
        Transaction transaction = mapper.toEntity(request);
        transaction.setUserId(userId);
        return mapper.toResponse(repository.save(transaction));
    }

    /** Loads the user's transaction, applies updates, and persists them. */
    @Override
    public TransactionResponse update(Long userId, Long id, TransactionRequest request) {
        Transaction transaction = require(userId, id);
        mapper.apply(request, transaction);
        return mapper.toResponse(repository.save(transaction));
    }

    /** Deletes a transaction after confirming it belongs to the user. */
    @Override
    public void delete(Long userId, Long id) {
        repository.delete(require(userId, id));
    }

    /** Fetches a transaction owned by the user or throws 404 Not Found. */
    private Transaction require(Long userId, Long id) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found"));
    }
}
