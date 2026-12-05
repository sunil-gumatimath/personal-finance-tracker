package com.finance.model;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class RecurringFrequencyTest {

    @Test
    void monthlyFromJan31StaysOnMonthEnd() {
        LocalDate feb = RecurringFrequency.MONTHLY.nextOccurrence(LocalDate.of(2024, 1, 31));
        assertEquals(LocalDate.of(2024, 2, 29), feb);
        assertEquals(LocalDate.of(2024, 3, 31), RecurringFrequency.MONTHLY.nextOccurrence(feb));
        assertEquals(LocalDate.of(2024, 4, 30), RecurringFrequency.MONTHLY.nextOccurrence(LocalDate.of(2024, 3, 31)));
        assertEquals(LocalDate.of(2024, 5, 31), RecurringFrequency.MONTHLY.nextOccurrence(LocalDate.of(2024, 4, 30)));
    }

    @Test
    void monthlyMidMonthKeepsDay() {
        assertEquals(LocalDate.of(2024, 2, 15),
                RecurringFrequency.MONTHLY.nextOccurrence(LocalDate.of(2024, 1, 15)));
    }

    @Test
    void yearlyLeapDayClampsToFeb28() {
        assertEquals(LocalDate.of(2025, 2, 28),
                RecurringFrequency.YEARLY.nextOccurrence(LocalDate.of(2024, 2, 29)));
    }
}
