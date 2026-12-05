package com.finance.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.finance.dto.TransactionRequest;
import com.finance.mapper.RecurringTransactionMapper;
import com.finance.model.RecurringFrequency;
import com.finance.model.RecurringTransaction;
import com.finance.model.TransactionType;
import com.finance.repository.RecurringTransactionRepository;
import com.finance.service.TransactionService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class RecurringTransactionServiceImplTest {

    @Test
    void processDueLogsEveryMissedDailyOccurrence() {
        RecurringTransactionRepository repository = mock(RecurringTransactionRepository.class);
        TransactionService transactions = mock(TransactionService.class);
        RecurringTransactionServiceImpl service =
                new RecurringTransactionServiceImpl(repository, new RecurringTransactionMapper(), transactions);

        LocalDate today = LocalDate.now();
        RecurringTransaction item = new RecurringTransaction();
        item.setId(1L);
        item.setUserId(7L);
        item.setTitle("Rent");
        item.setType(TransactionType.EXPENSE);
        item.setCategory("Rent");
        item.setAmount(new BigDecimal("500.00"));
        item.setFrequency(RecurringFrequency.DAILY);
        item.setNextDate(today.minusDays(2));
        item.setActive(true);
        when(repository.findAllByUserIdAndActiveTrueAndNextDateLessThanEqualOrderByNextDateAsc(eq(7L), eq(today)))
                .thenReturn(List.of(item));

        int logged = service.processDue(7L);

        assertEquals(3, logged);
        assertEquals(today.plusDays(1), item.getNextDate());
        ArgumentCaptor<TransactionRequest> captor = ArgumentCaptor.forClass(TransactionRequest.class);
        verify(transactions, times(3)).create(eq(7L), captor.capture());
        assertEquals(
                List.of(today.minusDays(2), today.minusDays(1), today),
                captor.getAllValues().stream().map(TransactionRequest::date).toList());
    }
}
