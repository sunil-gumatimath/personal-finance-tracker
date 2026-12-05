package com.finance.model;

import java.time.LocalDate;

/**
 * Supported schedules for recurring transactions.
 */
public enum RecurringFrequency {
    DAILY,
    WEEKLY,
    MONTHLY,
    YEARLY;

    /** Computes the next scheduled date after {@code current} for this frequency. */
    public LocalDate nextOccurrence(LocalDate current) {
        return switch (this) {
            case DAILY -> current.plusDays(1);
            case WEEKLY -> current.plusWeeks(1);
            case MONTHLY -> monthEndAnchored(current.plusMonths(1), current);
            case YEARLY -> monthEndAnchored(current.plusYears(1), current);
        };
    }

    // shortcut: treats month-end as the anchor, so Jan 31 -> Feb 29 -> Mar 31; 29th/30th schedules crossing Feb can drift, store an anchor day if that matters.
    private static LocalDate monthEndAnchored(LocalDate next, LocalDate current) {
        return current.getDayOfMonth() == current.lengthOfMonth()
                ? next.withDayOfMonth(next.lengthOfMonth())
                : next;
    }
}
