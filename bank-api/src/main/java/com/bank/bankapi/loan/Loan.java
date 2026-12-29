package com.bank.bankapi.loan;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "loans")
public class Loan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long customerId;

    @Column(nullable = false)
    private Long accountId;

    @Column(nullable = false, length = 3)
    private String currency;

    @Column(nullable = false, length = 20)
    private String loanType; // PERSONAL | HOME | AUTO | EDUCATION

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal principalAmount;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal annualInterestRate;

    @Column(nullable = false)
    private int tenureMonths;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal monthlyEmi;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal remainingBalance;

    @Column(nullable = false, length = 200)
    private String purpose;

    @Column(nullable = false, length = 20)
    private String status = "PENDING"; // PENDING | ACTIVE | REJECTED | CLOSED

    @Column(length = 200)
    private String rejectionReason;

    @Column(nullable = false, length = 60)
    private String requestedBy;

    @Column(length = 60)
    private String reviewedBy;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    private Instant disbursedAt;

    protected Loan() {}

    public Loan(
            Long customerId,
            Long accountId,
            String currency,
            String loanType,
            BigDecimal principalAmount,
            BigDecimal annualInterestRate,
            int tenureMonths,
            BigDecimal monthlyEmi,
            String purpose,
            String requestedBy) {
        this.customerId = customerId;
        this.accountId = accountId;
        this.currency = currency;
        this.loanType = loanType;
        this.principalAmount = principalAmount;
        this.annualInterestRate = annualInterestRate;
        this.tenureMonths = tenureMonths;
        this.monthlyEmi = monthlyEmi;
        this.remainingBalance = principalAmount;
        this.purpose = purpose;
        this.status = "PENDING";
        this.requestedBy = requestedBy;
        this.createdAt = Instant.now();
    }

    public void approve(String reviewer) {
        if (!"PENDING".equals(this.status)) {
            throw new IllegalArgumentException("Only pending loans can be approved");
        }
        this.status = "ACTIVE";
        this.reviewedBy = reviewer;
        this.disbursedAt = Instant.now();
    }

    public void reject(String reviewer, String reason) {
        if (!"PENDING".equals(this.status)) {
            throw new IllegalArgumentException("Only pending loans can be rejected");
        }
        this.status = "REJECTED";
        this.reviewedBy = reviewer;
        this.rejectionReason = (reason == null || reason.isBlank()) ? null : reason.trim();
    }

    public Long getId() { return id; }
    public Long getCustomerId() { return customerId; }
    public Long getAccountId() { return accountId; }
    public String getCurrency() { return currency; }
    public String getLoanType() { return loanType; }
    public BigDecimal getPrincipalAmount() { return principalAmount; }
    public BigDecimal getAnnualInterestRate() { return annualInterestRate; }
    public int getTenureMonths() { return tenureMonths; }
    public BigDecimal getMonthlyEmi() { return monthlyEmi; }
    public BigDecimal getRemainingBalance() { return remainingBalance; }
    public String getPurpose() { return purpose; }
    public String getStatus() { return status; }
    public String getRejectionReason() { return rejectionReason; }
    public String getRequestedBy() { return requestedBy; }
    public String getReviewedBy() { return reviewedBy; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getDisbursedAt() { return disbursedAt; }
}