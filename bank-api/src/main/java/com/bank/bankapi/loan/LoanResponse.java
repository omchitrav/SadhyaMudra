package com.bank.bankapi.loan;

import java.math.BigDecimal;
import java.time.Instant;

public record LoanResponse(
        Long id,
        Long customerId,
        String customerName,
        Long accountId,
        String accountNumber,
        String currency,
        String loanType,
        BigDecimal principalAmount,
        BigDecimal annualInterestRate,
        int tenureMonths,
        BigDecimal monthlyEmi,
        BigDecimal remainingBalance,
        String purpose,
        String status,
        String rejectionReason,
        String requestedBy,
        String reviewedBy,
        Instant createdAt,
        Instant disbursedAt
) {}